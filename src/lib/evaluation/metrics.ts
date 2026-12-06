import {
  METRIC_KEYS,
  type MetricDefinition,
  type MetricDirection,
  type MetricKey,
} from "@/lib/types";

export const METRICS: MetricDefinition[] = [
  {
    key: "answer_correctness",
    name: "Answer correctness",
    category: "rag",
    description:
      "Token-level F1 similarity between the produced answer and the expected answer.",
    unit: "score",
    direction: "higher",
    threshold: 0.7,
    weight: 1.5,
  },
  {
    key: "answer_relevance",
    name: "Answer relevance",
    category: "rag",
    description:
      "How much of the user's question is actually addressed by the answer.",
    unit: "score",
    direction: "higher",
    threshold: 0.6,
    weight: 1,
  },
  {
    key: "context_recall",
    name: "Context recall",
    category: "rag",
    description:
      "Share of the expected documents that appear in the retrieved context.",
    unit: "score",
    direction: "higher",
    threshold: 0.7,
    weight: 1.5,
  },
  {
    key: "context_precision",
    name: "Context precision",
    category: "rag",
    description:
      "Share of retrieved documents that are relevant to the question.",
    unit: "score",
    direction: "higher",
    threshold: 0.6,
    weight: 1,
  },
  {
    key: "faithfulness",
    name: "Faithfulness",
    category: "rag",
    description:
      "Whether each sentence of the answer is supported by retrieved context.",
    unit: "score",
    direction: "higher",
    threshold: 0.7,
    weight: 1.5,
  },
  {
    key: "tool_selection_accuracy",
    name: "Tool selection",
    category: "tools",
    description:
      "Jaccard overlap between expected and actually invoked tools.",
    unit: "score",
    direction: "higher",
    threshold: 0.7,
    weight: 1.5,
  },
  {
    key: "tool_arguments_accuracy",
    name: "Tool arguments",
    category: "tools",
    description:
      "Share of expected tool calls invoked with matching arguments.",
    unit: "score",
    direction: "higher",
    threshold: 0.7,
    weight: 1,
  },
  {
    key: "tool_trajectory_accuracy",
    name: "Tool trajectory",
    category: "tools",
    description:
      "Order-aware similarity between the expected and actual tool sequences.",
    unit: "score",
    direction: "higher",
    threshold: 0.7,
    weight: 1,
  },
  {
    key: "task_success",
    name: "Task success",
    category: "agent",
    description:
      "Weighted composite of all applicable per-case metrics (latency excluded).",
    unit: "score",
    direction: "higher",
    threshold: 0.7,
    weight: 2,
  },
  {
    key: "latency_ms",
    name: "Latency",
    category: "efficiency",
    description: "End-to-end target latency for the test case.",
    unit: "ms",
    direction: "lower",
    threshold: 5000,
    weight: 0,
  },
];

export const METRIC_MAP = METRICS.reduce<Record<MetricKey, MetricDefinition>>(
  (acc, metric) => {
    acc[metric.key] = metric;
    return acc;
  },
  {} as Record<MetricKey, MetricDefinition>
);

export function isMetricKey(value: string): value is MetricKey {
  return (METRIC_KEYS as readonly string[]).includes(value);
}

export function isPassing(direction: MetricDirection, score: number, threshold: number) {
  return direction === "higher" ? score >= threshold : score <= threshold;
}

export function metricLabel(key: MetricKey): string {
  return METRIC_MAP[key]?.name ?? key;
}
