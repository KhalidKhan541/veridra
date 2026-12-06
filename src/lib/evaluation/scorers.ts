import { METRIC_MAP } from "@/lib/evaluation/metrics";
import type { MetricKey, ToolCall } from "@/lib/types";

/** Deterministic, dependency-free scorers used by the built-in evaluation engine. */
export interface ScoreInput {
  input: string;
  expectedOutput?: string;
  expectedContexts?: string[];
  expectedTools?: string[];
  expectedToolCalls?: ToolCall[];
  output: string;
  contexts: string[];
  toolCalls: ToolCall[];
  latencyMs: number;
}

export interface ScoreOutcome {
  score: number | null;
  details?: string;
}

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "can", "do", "does",
  "for", "from", "how", "i", "in", "is", "it", "me", "my", "of", "on",
  "or", "our", "that", "the", "this", "to", "was", "what", "when", "where",
  "which", "who", "with", "you", "your",
]);

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text: string): string[] {
  return normalize(text)
    .split(" ")
    .filter((token) => token.length > 0 && !STOP_WORDS.has(token));
}

function tokenF1(expected: string[], actual: string[]): number {
  if (expected.length === 0 || actual.length === 0) return 0;
  const counts = new Map<string, number>();
  for (const token of actual) counts.set(token, (counts.get(token) ?? 0) + 1);
  let matches = 0;
  for (const token of expected) {
    const available = counts.get(token) ?? 0;
    if (available > 0) {
      matches += 1;
      counts.set(token, available - 1);
    }
  }
  if (matches === 0) return 0;
  const precision = matches / actual.length;
  const recall = matches / expected.length;
  return (2 * precision * recall) / (precision + recall);
}

function bestSimilarity(needle: string, haystack: string[]): number {
  const needleTokens = tokenize(needle);
  if (needleTokens.length === 0) return 0;
  let best = 0;
  for (const candidate of haystack) {
    const candidateTokens = tokenize(candidate);
    const f1 = tokenF1(needleTokens, candidateTokens);
    const needleText = normalize(needle);
    const candidateText = normalize(candidate);
    const substring =
      needleText.length > 0 &&
      (candidateText.includes(needleText) || needleText.includes(candidateText))
        ? 0.85
        : 0;
    best = Math.max(best, f1, substring);
  }
  return best;
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null";
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(",")}}`;
}

function longestCommonSubsequence(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  let previous = new Array<number>(b.length + 1).fill(0);
  for (const item of a) {
    const current = new Array<number>(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = item === b[j - 1] ? previous[j - 1] + 1 : Math.max(previous[j], current[j - 1]);
    }
    previous = current;
  }
  return previous[b.length];
}

function hasValue(values: string[] | undefined): values is string[] {
  return Array.isArray(values) && values.length > 0;
}

export function scoreMetric(key: MetricKey, data: ScoreInput): ScoreOutcome {
  switch (key) {
    case "answer_correctness": {
      if (!data.expectedOutput) {
        return { score: null, details: "No expected answer in the dataset" };
      }
      const score = tokenF1(tokenize(data.expectedOutput), tokenize(data.output));
      return { score: round(score), details: "Token-level F1 against the expected answer" };
    }

    case "answer_relevance": {
      const questionTokens = tokenize(data.input);
      if (questionTokens.length === 0) {
        return { score: null, details: "Question has no scorable tokens" };
      }
      const answerTokens = tokenize(data.output);
      const matches = questionTokens.filter((token) => answerTokens.includes(token)).length;
      return {
        score: round(matches / questionTokens.length),
        details: `${matches}/${questionTokens.length} question terms present in the answer`,
      };
    }

    case "context_recall": {
      if (!hasValue(data.expectedContexts)) {
        return { score: null, details: "No expected contexts in the dataset" };
      }
      const scores = data.expectedContexts.map((doc) => bestSimilarity(doc, data.contexts));
      return {
        score: round(mean(scores)),
        details: `${scores.filter((score) => score >= 0.5).length}/${scores.length} expected documents retrieved`,
      };
    }

    case "context_precision": {
      if (data.contexts.length === 0) {
        return { score: null, details: "Target returned no retrieved context" };
      }
      const references = hasValue(data.expectedContexts)
        ? data.expectedContexts
        : [data.input];
      const scores = data.contexts.map((doc) => bestSimilarity(doc, references));
      return {
        score: round(mean(scores)),
        details: `${scores.filter((score) => score >= 0.5).length}/${scores.length} retrieved documents relevant`,
      };
    }

    case "faithfulness": {
      if (data.contexts.length === 0) {
        return { score: null, details: "No context available to verify claims" };
      }
      const sentences = data.output
        .split(/[.!?]+/)
        .map((sentence) => sentence.trim())
        .filter((sentence) => sentence.length > 0);
      if (sentences.length === 0) {
        return { score: 0, details: "No answer claims to verify" };
      }
      const support = sentences.map((sentence) => {
        const claimTokens = tokenize(sentence);
        if (claimTokens.length === 0) return 0;
        let best = 0;
        for (const doc of data.contexts) {
          const docTokens = new Set(tokenize(doc));
          const matched = claimTokens.filter((token) => docTokens.has(token)).length;
          best = Math.max(best, matched / claimTokens.length);
        }
        return best;
      });
      return {
        score: round(mean(support)),
        details: `${support.filter((value) => value >= 0.5).length}/${support.length} sentences supported by context`,
      };
    }

    case "tool_selection_accuracy": {
      if (!hasValue(data.expectedTools)) {
        return { score: null, details: "No expected tools in the dataset" };
      }
      const expected = new Set(data.expectedTools);
      const actual = new Set(data.toolCalls.map((call) => call.name));
      const intersection = [...expected].filter((name) => actual.has(name)).length;
      const union = new Set([...expected, ...actual]).size;
      return {
        score: round(union === 0 ? 1 : intersection / union),
        details: `${intersection}/${expected.size} expected tools invoked`,
      };
    }

    case "tool_arguments_accuracy": {
      const expectations = data.expectedToolCalls ?? [];
      if (expectations.length === 0) {
        return { score: null, details: "No expected tool calls with arguments" };
      }
      const matches = expectations.filter((expected) =>
        data.toolCalls.some(
          (actual) =>
            actual.name === expected.name &&
            stableStringify(actual.arguments) === stableStringify(expected.arguments)
        )
      ).length;
      return {
        score: round(matches / expectations.length),
        details: `${matches}/${expectations.length} tool calls matched exactly`,
      };
    }

    case "tool_trajectory_accuracy": {
      if (!hasValue(data.expectedTools)) {
        return { score: null, details: "No expected tool sequence in the dataset" };
      }
      const actual = data.toolCalls.map((call) => call.name);
      const lcs = longestCommonSubsequence(data.expectedTools, actual);
      const denominator = Math.max(data.expectedTools.length, actual.length, 1);
      return {
        score: round(Math.min(1, lcs / denominator)),
        details: `Longest common sub-sequence: ${lcs}/${denominator}`,
      };
    }

    case "task_success": {
      const compositeKeys: MetricKey[] = [
        "answer_correctness",
        "answer_relevance",
        "context_recall",
        "context_precision",
        "faithfulness",
        "tool_selection_accuracy",
        "tool_arguments_accuracy",
        "tool_trajectory_accuracy",
      ];
      let weighted = 0;
      let totalWeight = 0;
      for (const metricKey of compositeKeys) {
        const outcome = scoreMetric(metricKey, data);
        if (outcome.score === null) continue;
        const weight = METRIC_MAP[metricKey].weight;
        weighted += outcome.score * weight;
        totalWeight += weight;
      }
      if (totalWeight === 0) {
        return { score: null, details: "No applicable metrics for this test case" };
      }
      return {
        score: round(weighted / totalWeight),
        details: "Weighted composite of all applicable metrics",
      };
    }

    case "latency_ms": {
      return { score: round(data.latencyMs), details: "End-to-end target latency" };
    }
  }
}
