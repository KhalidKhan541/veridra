import { env } from "@/config/env";
import type { TargetConfig } from "@/lib/types";
import { HttpProvider } from "@/lib/evaluation/providers/http";
import { MockProvider } from "@/lib/evaluation/providers/mock";
import { OpenAIProvider } from "@/lib/evaluation/providers/openai";
import type { ModelProvider } from "@/lib/evaluation/providers/types";

export function getProvider(target: TargetConfig): ModelProvider {
  switch (target.provider) {
    case "openai":
      if (!env.OPENAI_API_KEY) {
        throw new Error(
          "OPENAI_API_KEY is not configured. Set it in your environment or use the mock provider."
        );
      }
      return new OpenAIProvider(
        target.model ?? env.VERIDRA_DEFAULT_MODEL,
        env.OPENAI_API_KEY
      );

    case "http":
      if (!target.endpoint) {
        throw new Error("This target is missing an HTTP endpoint.");
      }
      return new HttpProvider(target.endpoint);

    case "mock":
    default:
      return new MockProvider();
  }
}
