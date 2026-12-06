import { env } from "@/config/env";
import type { ToolCall } from "@/lib/types";
import {
  createTraceEvent,
  type ModelProvider,
  type ProviderRequest,
} from "@/lib/evaluation/providers/types";

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

function parseToolCalls(raw: unknown): ToolCall[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const record = asRecord(item);
    const fn = asRecord(record.function);
    const name = typeof fn.name === "string" ? fn.name : "";
    if (!name) return [];
    let args: JsonRecord = {};
    if (typeof fn.arguments === "string") {
      try {
        args = asRecord(JSON.parse(fn.arguments));
      } catch {
        args = {};
      }
    } else {
      args = asRecord(fn.arguments);
    }
    return [{ name, arguments: args }];
  });
}

/** Any OpenAI-compatible chat completions API (OpenAI, OpenRouter, vLLM, Ollama, ...). */
export class OpenAIProvider implements ModelProvider {
  readonly kind = "openai" as const;

  constructor(
    private readonly model: string,
    private readonly apiKey: string,
    private readonly baseUrl: string = env.OPENAI_BASE_URL
  ) {}

  async invoke(request: ProviderRequest) {
    const started = Date.now();
    const messages = [
      ...(request.systemPrompt
        ? [{ role: "system", content: request.systemPrompt }]
        : []),
      { role: "user", content: request.input },
    ];

    const body: JsonRecord = {
      model: request.model ?? this.model,
      messages,
      temperature: request.temperature ?? 0,
    };
    if (request.maxTokens) body.max_tokens = request.maxTokens;
    if ((request.tools?.length ?? 0) > 0) {
      body.tools = request.tools?.map((tool) => ({
        type: "function",
        function: {
          name: tool.name,
          description: tool.description,
          parameters: tool.parameters ?? { type: "object", properties: {} },
        },
      }));
    }

    const response = await fetch(`${this.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`Model provider returned ${response.status} ${response.statusText}`);
    }

    const payload = asRecord(await response.json());
    const choices = Array.isArray(payload.choices) ? payload.choices : [];
    const message = asRecord(asRecord(choices[0]).message);
    const output = typeof message.content === "string" ? message.content : "";
    const toolCalls = parseToolCalls(message.tool_calls);
    const extraContexts = payload.contexts ?? message.contexts;
    const contexts = Array.isArray(extraContexts)
      ? extraContexts
          .map((item) =>
            typeof item === "string" ? item : asTextFromRecord(asRecord(item))
          )
          .filter(Boolean)
      : [];

    const usage = asRecord(payload.usage);

    return {
      output,
      contexts,
      toolCalls,
      trace: [
        createTraceEvent(
          "llm",
          typeof payload.model === "string" ? payload.model : this.model,
          { messages, tools: request.tools?.map((tool) => tool.name) ?? [] },
          { output, toolCalls },
          Date.now() - started
        ),
      ],
      latencyMs: Date.now() - started,
      usage: {
        promptTokens: typeof usage.prompt_tokens === "number" ? usage.prompt_tokens : undefined,
        completionTokens:
          typeof usage.completion_tokens === "number" ? usage.completion_tokens : undefined,
      },
    };
  }
}

function asTextFromRecord(record: JsonRecord): string {
  for (const key of ["content", "text", "page_content", "document"]) {
    if (typeof record[key] === "string") return record[key] as string;
  }
  return "";
}
