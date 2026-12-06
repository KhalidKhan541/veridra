import type { ProviderResult, ToolCall } from "@/lib/types";
import {
  createTraceEvent,
  type ModelProvider,
  type ProviderRequest,
} from "@/lib/evaluation/providers/types";

interface KnowledgeDoc {
  id: string;
  content: string;
  keywords: string[];
}

/** A tiny deterministic knowledge base so Veridra works with zero configuration. */
export const MOCK_KNOWLEDGE_BASE: KnowledgeDoc[] = [
  {
    id: "refund-policy",
    content:
      "Refunds are available within 30 days of purchase for unused items in their original packaging.",
    keywords: ["refund", "return", "money", "days", "policy", "purchase"],
  },
  {
    id: "shipping-times",
    content:
      "Standard shipping takes 5 to 7 business days and express shipping takes 2 business days.",
    keywords: ["shipping", "delivery", "ship", "days", "track", "order", "arrive"],
  },
  {
    id: "api-keys",
    content:
      "API keys can be rotated from the dashboard settings page and the previous key stays active for 24 hours.",
    keywords: ["api", "key", "rotate", "token", "credential", "access", "security"],
  },
  {
    id: "pricing",
    content:
      "The Pro plan costs 49 dollars per month and includes unlimited projects and priority support.",
    keywords: ["price", "pricing", "cost", "plan", "pro", "month", "billing", "subscription"],
  },
  {
    id: "account-access",
    content:
      "Reset your password using the forgot password link on the sign in page and then sign in again.",
    keywords: ["password", "login", "sign", "account", "forgot", "access", "locked"],
  },
];

function hash(input: string): number {
  let value = 0;
  for (let i = 0; i < input.length; i += 1) {
    value = (value * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(value);
}

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function selectDocuments(input: string) {
  const tokens = tokenize(input);
  const scored = MOCK_KNOWLEDGE_BASE.map((doc) => ({
    doc,
    score: doc.keywords.filter((keyword) => tokens.includes(keyword)).length,
  })).sort((a, b) => b.score - a.score);
  const relevant = scored.filter((item) => item.score > 0).slice(0, 2);
  if (relevant.length > 0) return relevant.map((item) => item.doc);
  return [MOCK_KNOWLEDGE_BASE[hash(input) % MOCK_KNOWLEDGE_BASE.length]];
}

function selectTools(input: string, available: string[]): ToolCall[] {
  if (available.length === 0) return [];
  const text = input.toLowerCase();
  const choose = (names: string[]) => {
    const match = available.find((name) =>
      names.some((candidate) => name.toLowerCase().includes(candidate))
    );
    return match ?? available[0];
  };

  if (/order|track|shipment|delivery/.test(text)) {
    return [
      {
        name: choose(["lookup_order", "order"]),
        arguments: { order_id: "ORD-12345" },
      },
    ];
  }

  if (/calculate|refund amount|total amount/.test(text)) {
    return [
      {
        name: choose(["calculate", "refund"]),
        arguments: { amount: 100, currency: "USD" },
      },
    ];
  }

  return [
    {
      name: choose(["search", "knowledge", "retrieve"]),
      arguments: { query: input },
    },
  ];
}

export class MockProvider implements ModelProvider {
  readonly kind = "mock" as const;

  async invoke(request: ProviderRequest): Promise<ProviderResult> {
    const started = Date.now();
    const documents = selectDocuments(request.input);
    const contexts = documents.map((doc) => `${doc.id}: ${doc.content}`);
    const top = documents[0];
    const answer = `Based on our documentation, ${top.content}`;
    const toolCalls = selectTools(
      request.input,
      (request.tools ?? []).map((tool) => tool.name)
    );

    const trace = [
      createTraceEvent(
        "retrieval",
        "vector_search",
        { query: request.input, topK: contexts.length },
        contexts
      ),
      ...toolCalls.map((call) =>
        createTraceEvent("tool", call.name, call.arguments, { status: "success" })
      ),
      createTraceEvent(
        "llm",
        request.model ?? "veridra-mock-v1",
        { system: request.systemPrompt, input: request.input },
        { output: answer }
      ),
    ];

    return {
      output: answer,
      contexts,
      toolCalls,
      trace,
      latencyMs: Math.max(1, Date.now() - started) + 60 + (hash(request.input) % 240),
    };
  }
}
