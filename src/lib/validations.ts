import { z } from "zod";

export const metricKeySchema = z.enum([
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
]);

export const providerKindSchema = z.enum(["mock", "openai", "http"]);

export const toolCallSchema = z.object({
  name: z.string().min(1),
  arguments: z.record(z.unknown()).default({}),
});

export const toolDefinitionSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional().default(""),
  parameters: z.record(z.unknown()).optional().default({}),
});

export const testCaseInputSchema = z.object({
  id: z.string().optional(),
  input: z.string().min(1, "Input is required"),
  expectedOutput: z.string().optional().default(""),
  expectedContexts: z.array(z.string()).default([]),
  expectedTools: z.array(z.string()).default([]),
  expectedToolCalls: z.array(toolCallSchema).default([]),
  metadata: z.record(z.string()).default({}),
});

export const datasetInputSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  description: z.string().max(500).optional().default(""),
  tags: z.array(z.string()).default([]),
  cases: z.array(testCaseInputSchema).min(1, "Add at least one test case").max(200),
});

export const targetInputSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters").max(100),
    description: z.string().max(500).optional().default(""),
    provider: providerKindSchema,
    model: z.string().optional().default(""),
    endpoint: z.string().optional().default(""),
    systemPrompt: z.string().optional().default(""),
    tools: z.array(toolDefinitionSchema).default([]),
    temperature: z.number().min(0).max(2).optional().default(0),
    maxTokens: z.number().int().positive().max(32000).optional().default(1024),
  })
  .superRefine((value, ctx) => {
    if (value.provider === "http" && !value.endpoint.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endpoint"],
        message: "An endpoint URL is required for HTTP targets",
      });
    }
    if (value.provider === "openai" && !value.model.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["model"],
        message: "A model name is required for OpenAI-compatible targets",
      });
    }
  });

export const runInputSchema = z.object({
  name: z.string().optional().default(""),
  datasetId: z.string().min(1),
  targetId: z.string().min(1),
  metricKeys: z.array(metricKeySchema).min(1, "Select at least one metric"),
});

export type DatasetInput = z.infer<typeof datasetInputSchema>;
export type TargetInput = z.infer<typeof targetInputSchema>;
export type RunInput = z.infer<typeof runInputSchema>;
export type TestCaseInput = z.infer<typeof testCaseInputSchema>;
