/**
 * Shared domain types for Veridra.
 *
 * Veridra evaluates "targets" (agents, RAG pipelines or tool-using workflows)
 * against labelled datasets and stores the resulting runs, traces and scores.
 */

export const METRIC_KEYS = [
  "answer_correctness",
  "answer_relevance",
  "context_recall",
  "context_precision",
  "faithfulness",
  "tool_selection_accuracy",
  "tool_arguments_accuracy",
  "tool_trajectory_accuracy",
  "task_success",
  "latency_ms",
] as const;

export type MetricKey = (typeof METRIC_KEYS)[number];
export type MetricCategory = "rag" | "tools" | "agent" | "efficiency";
export type MetricUnit = "score" | "ms";
export type MetricDirection = "higher" | "lower";

export interface MetricDefinition {
  key: MetricKey;
  name: string;
  category: MetricCategory;
  description: string;
  unit: MetricUnit;
  direction: MetricDirection;
  /** Score at or beyond which a metric is considered passing. */
  threshold: number;
  /** Relative weight used when computing the composite task-success score. */
  weight: number;
}

export type ProviderKind = "mock" | "openai" | "http";

export interface ToolDefinition {
  name: string;
  description?: string;
  parameters?: Record<string, unknown>;
}

export interface ToolCall {
  name: string;
  arguments: Record<string, unknown>;
}

export type TraceEventType = "llm" | "retrieval" | "tool" | "error" | "info";

export interface TraceEvent {
  id: string;
  type: TraceEventType;
  name?: string;
  input?: unknown;
  output?: unknown;
  latencyMs?: number;
  timestamp: string;
}

export interface TargetConfig {
  id: string;
  name: string;
  description?: string;
  provider: ProviderKind;
  /** Model name. Used by the OpenAI-compatible provider and as mock metadata. */
  model?: string;
  /** HTTP endpoint for the "http" provider. */
  endpoint?: string;
  systemPrompt?: string;
  tools: ToolDefinition[];
  temperature?: number;
  maxTokens?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TestCase {
  id: string;
  input: string;
  expectedOutput?: string;
  /** Expected retrieved documents (ids, titles or content snippets). */
  expectedContexts?: string[];
  /** Expected tool names, in the order they should be called. */
  expectedTools?: string[];
  /** Optional expected tool calls with arguments, for argument-level scoring. */
  expectedToolCalls?: ToolCall[];
  metadata?: Record<string, string>;
}

export interface Dataset {
  id: string;
  name: string;
  description?: string;
  tags: string[];
  cases: TestCase[];
  createdAt: string;
  updatedAt: string;
}

export interface ProviderResult {
  output: string;
  contexts: string[];
  toolCalls: ToolCall[];
  trace: TraceEvent[];
  latencyMs: number;
  usage?: { promptTokens?: number; completionTokens?: number };
}

export interface MetricResult {
  key: MetricKey;
  score: number | null;
  passed: boolean;
  threshold: number;
  details?: string;
}

export interface CaseResult {
  caseId: string;
  input: string;
  expectedOutput?: string;
  output: string;
  contexts: string[];
  toolCalls: ToolCall[];
  metrics: MetricResult[];
  latencyMs: number;
  passed: boolean;
  error?: string;
  trace: TraceEvent[];
}

export interface AggregatedMetric {
  key: MetricKey;
  name: string;
  category: MetricCategory;
  unit: MetricUnit;
  direction: MetricDirection;
  threshold: number;
  mean: number;
  min: number;
  max: number;
  evaluatedCount: number;
  passedCount: number;
}

export interface RunSummary {
  totalCases: number;
  passedCases: number;
  failedCases: number;
  successRate: number;
  averageScore: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  totalLatencyMs: number;
}

export type RunStatus = "queued" | "running" | "completed" | "failed";

export interface EvaluationRun {
  id: string;
  name: string;
  datasetId: string;
  datasetName: string;
  targetId: string;
  targetName: string;
  metricKeys: MetricKey[];
  status: RunStatus;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  progress: { completed: number; total: number };
  results: CaseResult[];
  metrics: AggregatedMetric[];
  summary: RunSummary;
  error?: string;
}

export interface RunComparisonRow {
  key: MetricKey;
  name: string;
  category: MetricCategory;
  unit: MetricUnit;
  direction: MetricDirection;
  baseline: number | null;
  candidate: number | null;
  delta: number | null;
  verdict: "improved" | "regressed" | "unchanged" | "unavailable";
}

export interface RunComparison {
  baseline: Pick<EvaluationRun, "id" | "name" | "createdAt" | "status">;
  candidate: Pick<EvaluationRun, "id" | "name" | "createdAt" | "status">;
  rows: RunComparisonRow[];
  baselineSuccessRate: number;
  candidateSuccessRate: number;
}
