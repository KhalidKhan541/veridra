import { Logger } from "@/utils/logger";
import { executeRun } from "@/lib/evaluation/runner";
import {
  createDataset,
  createRun,
  createTarget,
  listDatasets,
  listRuns,
  listTargets,
} from "@/lib/storage";
import { METRIC_KEYS, type MetricKey } from "@/lib/types";

const logger = new Logger("Seed");

const DEFAULT_METRICS: MetricKey[] = METRIC_KEYS.filter(
  (key) => key !== "tool_arguments_accuracy" && key !== "tool_trajectory_accuracy"
);

let seedPromise: Promise<void> | null = null;

/** Seeds a small usable workspace on first boot so the dashboard is never empty. */
export function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seed().catch((error: unknown) => {
      seedPromise = null;
      logger.error("Failed to seed workspace", error);
    });
  }
  return seedPromise;
}

async function seed(): Promise<void> {
  const [datasets, targets, runs] = await Promise.all([
    listDatasets(),
    listTargets(),
    listRuns(),
  ]);

  const dataset =
    datasets[0] ??
    (await createDataset({
      name: "Support FAQ · RAG gold set",
      description: "Five labelled questions grounded in the mock knowledge base.",
      tags: ["rag", "support", "demo"],
      cases: [
        {
          input: "What is your refund policy?",
          expectedOutput:
            "Based on our documentation, Refunds are available within 30 days of purchase for unused items in their original packaging.",
          expectedContexts: [
            "Refunds are available within 30 days of purchase for unused items in their original packaging.",
          ],
          expectedTools: ["search_knowledge_base"],
        },
        {
          input: "How long does standard shipping take?",
          expectedOutput:
            "Based on our documentation, Standard shipping takes 5 to 7 business days and express shipping takes 2 business days.",
          expectedContexts: [
            "Standard shipping takes 5 to 7 business days and express shipping takes 2 business days.",
          ],
          expectedTools: ["search_knowledge_base"],
        },
        {
          input: "How can I rotate my API key?",
          expectedOutput:
            "Based on our documentation, API keys can be rotated from the dashboard settings page and the previous key stays active for 24 hours.",
          expectedContexts: [
            "API keys can be rotated from the dashboard settings page and the previous key stays active for 24 hours.",
          ],
          expectedTools: ["search_knowledge_base"],
        },
        {
          input: "How much does the Pro plan cost?",
          expectedOutput:
            "Based on our documentation, The Pro plan costs 49 dollars per month and includes unlimited projects and priority support.",
          expectedContexts: [
            "The Pro plan costs 49 dollars per month and includes unlimited projects and priority support.",
          ],
          expectedTools: ["search_knowledge_base"],
        },
        {
          input: "I forgot my password, how can I get back into my account?",
          expectedOutput:
            "Based on our documentation, Reset your password using the forgot password link on the sign in page and then sign in again.",
          expectedContexts: [
            "Reset your password using the forgot password link on the sign in page and then sign in again.",
          ],
          expectedTools: ["search_knowledge_base"],
        },
      ],
    }));

  const target =
    targets[0] ??
    (await createTarget({
      name: "Mock support agent",
      description: "Deterministic RAG + tool agent, no API key required.",
      provider: "mock",
      model: "veridra-mock-v1",
      systemPrompt: "You are a helpful support assistant. Answer using the provided context.",
      tools: [
        {
          name: "search_knowledge_base",
          description: "Search the internal knowledge base",
          parameters: { type: "object", properties: { query: { type: "string" } } },
        },
        {
          name: "lookup_order",
          description: "Look up an order by id",
          parameters: { type: "object", properties: { order_id: { type: "string" } } },
        },
        {
          name: "calculate_refund",
          description: "Calculate a refund amount",
          parameters: { type: "object", properties: { amount: { type: "number" } } },
        },
      ],
      temperature: 0,
      maxTokens: 1024,
    }));

  if (runs.length === 0) {
    const run = await createRun(
      {
        name: "Baseline · mock support agent",
        datasetId: dataset.id,
        targetId: target.id,
        metricKeys: DEFAULT_METRICS,
      },
      dataset,
      target
    );
    await executeRun(run.id);
  }
}
