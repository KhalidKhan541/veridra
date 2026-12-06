import { METRIC_MAP, METRICS } from "@/lib/evaluation/metrics";
import type {
  EvaluationRun,
  RunComparison,
  RunComparisonRow,
} from "@/lib/types";

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function compareRuns(baseline: EvaluationRun, candidate: EvaluationRun): RunComparison {
  const selected = METRICS.filter(
    (metric) =>
      baseline.metricKeys.includes(metric.key) || candidate.metricKeys.includes(metric.key)
  );

  const rows: RunComparisonRow[] = selected.map((definition) => {
    const baselineMetric = baseline.metrics.find((metric) => metric.key === definition.key);
    const candidateMetric = candidate.metrics.find((metric) => metric.key === definition.key);
    const base = baselineMetric?.mean ?? null;
    const next = candidateMetric?.mean ?? null;

    if (base === null || next === null) {
      return {
        key: definition.key,
        name: definition.name,
        category: definition.category,
        unit: definition.unit,
        direction: definition.direction,
        baseline: base,
        candidate: next,
        delta: null,
        verdict: "unavailable",
      };
    }

    const definitionForDirection = METRIC_MAP[definition.key];
    const delta = round(
      definitionForDirection.direction === "lower" ? base - next : next - base
    );

    return {
      key: definition.key,
      name: definition.name,
      category: definition.category,
      unit: definition.unit,
      direction: definition.direction,
      baseline: base,
      candidate: next,
      delta,
      verdict:
        Math.abs(delta) < 0.001 ? "unchanged" : delta > 0 ? "improved" : "regressed",
    };
  });

  return {
    baseline: {
      id: baseline.id,
      name: baseline.name,
      createdAt: baseline.createdAt,
      status: baseline.status,
    },
    candidate: {
      id: candidate.id,
      name: candidate.name,
      createdAt: candidate.createdAt,
      status: candidate.status,
    },
    rows,
    baselineSuccessRate: baseline.summary.successRate,
    candidateSuccessRate: candidate.summary.successRate,
  };
}
