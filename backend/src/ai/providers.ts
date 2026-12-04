import { env } from "@/shared/config/env";

export type AIGateway = "openrouter" | "anthropic" | "ollama";

export type ResolvedAIModel = {
  gateway: AIGateway;
  model: string;
};

const DEFAULT_MODELS: Record<AIGateway, string> = {
  openrouter: "openai/gpt-oss-20b:free",
  anthropic: "claude-3-5-haiku-latest",
  ollama: "llama3.2:1b",
};

export function isAIGateway(value: string): value is AIGateway {
  return value === "openrouter" || value === "anthropic" || value === "ollama";
}

export function defaultModelFor(gateway: AIGateway): string {
  return DEFAULT_MODELS[gateway];
}

export function resolveAIModel(override?: {
  gateway?: string | null;
  model?: string | null;
}): ResolvedAIModel {
  const gatewayValue = override?.gateway?.trim() || env.AI_GATEWAY;
  if (!isAIGateway(gatewayValue)) {
    throw new Error(`Unsupported AI gateway: ${gatewayValue}`);
  }

  const model =
    override?.model?.trim() ||
    env.AI_MODEL.trim() ||
    defaultModelFor(gatewayValue);

  return { gateway: gatewayValue, model };
}
