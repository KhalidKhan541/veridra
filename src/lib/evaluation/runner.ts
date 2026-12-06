import { Logger } from "@/utils/logger";
import { now } from "@/lib/id";
import { getDataset, getRun, getTarget, updateRun } from "@/lib/storage";
import { isPassing, METRIC_MAP } from "@/lib/evaluation/metrics";
import { scoreMetric } from "@/lib/evaluation/scorers";
import { getProvider } from "@/lib/evaluation/providers/registry";
import { createTraceEvent } from "@/lib/evaluation/providers/types";
import type {
  AggregatedMetric,
  CaseResult,
  EvaluationRun,
  MetricKey,
  ProviderResult,
  RunSummary,
  TestCase,
} from "@/lib/types";

const logger = new Logger("Evaluation:Runner");
const activeRuns = new Set<string>();

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function percentile(sorted: number[], fraction: number): number {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(fraction * sorted.length) - 1));
  return sorted[index];
}

function buildResult(
  testCase: TestCase,
  response: ProviderResult,
  metricKeys: MetricKey[]
): CaseResult {
  const scoreInput = {
    input: testCase.input,
    expectedOutput: testCase.expectedOutput,
    expectedContexts: testCase.expectedContexts,
    expectedTools: testCase.expectedTools,
    expectedToolCalls: testCase.expectedToolCalls,
    output: response.output,
    contexts: response.contexts,
    toolCalls: response.toolCalls,
    latencyMs: response.latencyMs,
  };

  const metrics = metricKeys.map((key) => {
    const definition = METRIC_MAP[key];
    const outcome = scoreMetric(key, scoreInput);
    return {
      key,
      score: outcome.score,
      passed:
        outcome.score === null
          ? true
          : isPassing(definition.direction, outcome.score, definition.threshold),
      threshold: definition.threshold,
      details: outcome.details,
    };
  });

  return {
    caseId: testCase.id,
    input: testCase.input,
    expectedOutput: testCase.expectedOutput,
    output: response.output,
    contexts: response.contexts,
    toolCalls: response.toolCalls,
    metrics,
    latencyMs: response.latencyMs,
    passed: metrics.every((metric) => metric.passed),
    trace: response.trace,
  };
}

function failedResult(testCase: TestCase, metricKeys: MetricKey[], message: string): CaseResult {
  return {
    caseId: testCase.id,
    input: testCase.input,
    expectedOutput: testCase.expectedOutput,
    output: "",
    contexts: [],
    toolCalls: [],
    metrics: metricKeys.map((key) => ({
      key,
      score: null,
      passed: false,
      threshold: METRIC_MAP[key].threshold,
      details: "Target invocation failed",
    })),
    latencyMs: 0,
    passed: false,
    error: message,
    trace: [createTraceEvent("error", "target_invocation", { input: testCase.input }, message)],
  };
}

function aggregate(results: CaseResult[], metricKeys: MetricKey[]) {
  const metrics: AggregatedMetric[] = metricKeys.map((key) => {
    const definition = METRIC_MAP[key];
    const recorded = results
      .map((result) => result.metrics.find((metric) => metric.key === key))
      .filter((metric): metric is NonNullable<typeof metric> => Boolean(metric));
    const scores = recorded
      .map((metric) => metric.score)
      .filter((score): score is number => score !== null);

    return {
      key,
      name: definition.name,
      category: definition.category,
      unit: definition.unit,
      direction: definition.direction,
      threshold: definition.threshold,
      mean: round(average(scores)),
      min: scores.length > 0 ? round(Math.min(...scores)) : 0,
      max: scores.length > 0 ? round(Math.max(...scores)) : 0,
      evaluatedCount: scores.length,
      passedCount: recorded.filter(
        (metric) => metric.score !== null && metric.passed
      ).length,
    };
  });

  const scoreValues = results
    .flatMap((result) => result.metrics)
    .filter((metric) => metric.score !== null && METRIC_MAP[metric.key].unit === "score")
    .map((metric) => metric.score as number);
  const latencies = results.map((result) => result.latencyMs).sort((a, b) => a - b);
  const passedCases = results.filter((result) => result.passed).length;

  const summary: RunSummary = {
    totalCases: results.length,
    passedCases,
    failedCases: results.length - passedCases,
    successRate: results.length === 0 ? 0 : round(passedCases / results.length),
    averageScore: round(average(scoreValues)),
    p50LatencyMs: round(percentile(latencies, 0.5)),
    p95LatencyMs: round(percentile(latencies, 0.95)),
    totalLatencyMs: round(latencies.reduce((sum, value) => sum + value, 0)),
  };

  return { metrics, summary };
}

/** Fire-and-forget execution used by the API so clients can poll progress. */
export function startRun(runId: string): void {
  if (activeRuns.has(runId)) return;
  activeRuns.add(runId);
  void executeRun(runId)
    .catch((error: unknown) =>
      logger.error("Unhandled run failure", error instanceof Error ? error : String(error))
    )
    .finally(() => activeRuns.delete(runId));
}

/** Executes a queued run end-to-end. Safe to await directly (used for seeding). */
export async function executeRun(runId: string): Promise<EvaluationRun | null> {
  const run = await getRun(runId);
  if (!run || run.status === "completed") return run;
  if (activeRuns.has(runId) && run.status === "running") return run;

  const dataset = await getDataset(run.datasetId);
  const target = await getTarget(run.targetId);

  if (!dataset || !target) {
    logger.error("Run references missing dataset or target", { runId });
    return updateRun(runId, {
      status: "failed",
      finishedAt: now(),
      error: "The dataset or target for this run no longer exists.",
    });
  }

  try {
    await updateRun(runId, {
      status: "running",
      startedAt: run.startedAt ?? now(),
      error: undefined,
    });

    const provider = getProvider(target);
    const results: CaseResult[] = [];

    logger.action("Starting evaluation run", {
      runId,
      dataset: dataset.name,
      target: target.name,
      cases: dataset.cases.length,
    });

    for (const testCase of dataset.cases) {
      let result: CaseResult;
      try {
        const response = await provider.invoke({
          input: testCase.input,
          systemPrompt: target.systemPrompt,
          tools: target.tools,
          model: target.model,
          temperature: target.temperature,
          maxTokens: target.maxTokens,
        });
        result = buildResult(testCase, response, run.metricKeys);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        logger.warn("Test case failed", { caseId: testCase.id, message });
        result = failedResult(testCase, run.metricKeys, message);
      }

      results.push(result);
      await updateRun(runId, {
        results: [...results],
        progress: { completed: results.length, total: dataset.cases.length },
      });
    }

    const { metrics, summary } = aggregate(results, run.metricKeys);
    const finished = await updateRun(runId, {
      status: "completed",
      finishedAt: now(),
      results,
      metrics,
      summary,
      progress: { completed: results.length, total: dataset.cases.length },
    });

    logger.info("Evaluation run completed", {
      runId,
      successRate: summary.successRate,
      averageScore: summary.averageScore,
    });
    return finished;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error("Evaluation run failed", { runId, message });
    return updateRun(runId, { status: "failed", finishedAt: now(), error: message });
  }
}
