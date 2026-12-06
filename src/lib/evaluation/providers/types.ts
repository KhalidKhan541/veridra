import type {
  ProviderKind,
  ProviderResult,
  ToolDefinition,
  TraceEvent,
} from "@/lib/types";

export interface ProviderRequest {
  input: string;
  systemPrompt?: string;
  tools?: ToolDefinition[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

/**
 * Every target backend implements this interface, so Veridra can evaluate
 * mock agents, remote HTTP agents or any OpenAI-compatible model unchanged.
 */
export interface ModelProvider {
  readonly kind: ProviderKind;
  invoke(request: ProviderRequest): Promise<ProviderResult>;
}

export function createTraceEvent(
  type: TraceEvent["type"],
  name: string,
  input?: unknown,
  output?: unknown,
  latencyMs?: number
): TraceEvent {
  return {
    id: createTraceId(),
    type,
    name,
    input,
    output,
    latencyMs,
    timestamp: new Date().toISOString(),
  };
}

function createTraceId(): string {
  return `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
