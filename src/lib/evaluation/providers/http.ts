import type { ToolCall, TraceEvent, TraceEventType } from "@/lib/types";
import {
  createTraceEvent,
  type ModelProvider,
  type ProviderRequest,
} from "@/lib/evaluation/providers/types";

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as JsonRecord;
  }
  return {};
}

function asText(value: unknown): string {
  if (typeof value === "string") return value;
  const record = asRecord(value);
  for (const key of ["content", "text", "value", "output", "answer", "name"]) {
    if (typeof record[key] === "string") return record[key] as string;
  }
  return "";
}

function parseArguments(value: unknown): JsonRecord {
  if (typeof value === "string") {
    try {
      return asRecord(JSON.parse(value));
    } catch {
      return {};
    }
  }
  return asRecord(value);
}

function extractContexts(payload: JsonRecord): string[] {
  const raw = payload.contexts ?? payload.documents ?? payload.sources ?? payload.context ?? [];
  const items = Array.isArray(raw) ? raw : [raw];
  return items.map(asText).filter((item) => item.length > 0);
}

function extractToolCalls(payload: JsonRecord): ToolCall[] {
  const raw = payload.toolCalls ?? payload.tool_calls ?? payload.tools_used ?? [];
  const items = Array.isArray(raw) ? raw : [];
  return items.flatMap((item) => {
    const record = asRecord(item);
    const functionRecord = asRecord(record.function);
    const name = asText(record.name ?? functionRecord.name);
    if (!name) return [];
    return [
      {
        name,
        arguments: parseArguments(
          record.arguments ?? record.args ?? functionRecord.arguments ?? functionRecord.args
        ),
      },
    ];
  });
}

function extractTrace(payload: JsonRecord): TraceEvent[] {
  const raw = payload.trace ?? payload.steps ?? payload.events ?? [];
  const items = Array.isArray(raw) ? raw : [];
  return items.flatMap((item, index) => {
    const record = asRecord(item);
    const allowed: TraceEventType[] = ["llm", "retrieval", "tool", "error", "info"];
    const rawType = asText(record.type ?? record.kind);
    const type = (allowed.includes(rawType as TraceEventType) ? rawType : "info") as TraceEventType;
    return [
      {
        id: typeof record.id === "string" ? record.id : `evt_http_${index}_${Date.now()}`,
        type,
        name: asText(record.name) || undefined,
        input: record.input,
        output: record.output,
        latencyMs: typeof record.latencyMs === "number" ? record.latencyMs : undefined,
        timestamp:
          typeof record.timestamp === "string" ? record.timestamp : new Date().toISOString(),
      },
    ];
  });
}

/** Calls an arbitrary HTTP agent endpoint with a documented JSON contract. */
export class HttpProvider implements ModelProvider {
  readonly kind = "http" as const;

  constructor(private readonly endpoint: string) {}

  async invoke(request: ProviderRequest) {
    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30_000);

    try {
      const headers: Record<string, string> = { "content-type": "application/json" };
      const apiKey = process.env.VERIDRA_TARGET_API_KEY;
      if (apiKey) headers.authorization = `Bearer ${apiKey}`;

      const response = await fetch(this.endpoint, {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          input: request.input,
          systemPrompt: request.systemPrompt,
          tools: request.tools ?? [],
          model: request.model,
          temperature: request.temperature,
          maxTokens: request.maxTokens,
        }),
      });

      if (!response.ok) {
        throw new Error(`Target endpoint returned ${response.status} ${response.statusText}`);
      }

      const payload = asRecord(await response.json());
      const latencyMs = Date.now() - started;
      const output = asText(payload.output ?? payload.answer ?? payload.response ?? payload.text);
      const contexts = extractContexts(payload);
      const toolCalls = extractToolCalls(payload);
      const trace = extractTrace(payload);

      return {
        output,
        contexts,
        toolCalls,
        trace:
          trace.length > 0
            ? trace
            : [
                createTraceEvent(
                  "llm",
                  request.model ?? "http-agent",
                  { input: request.input },
                  { output }
                ),
                ...(contexts.length > 0
                  ? [createTraceEvent("retrieval", "remote_context", undefined, contexts)]
                  : []),
                ...toolCalls.map((call) =>
                  createTraceEvent("tool", call.name, call.arguments, { status: "success" })
                ),
              ],
        latencyMs,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
