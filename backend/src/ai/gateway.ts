import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText, type LanguageModel } from "ai";
import { env } from "@/shared/config/env";
import { logger } from "@/shared/logger";
import { parseReportContent } from "@/ai/report-schema";
import type { AIGateway } from "@/ai/providers";
import type { ReportContent } from "@/db/schema";

export type GenerateReportInput = {
  gateway: AIGateway;
  model: string;
  system: string;
  prompt: string;
  maxOutputTokens?: number;
  timeoutMs?: number;
};

export type GenerateReportResult = {
  content: ReportContent;
  text: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
};

type AIGatewayDeps = {
  generateText: typeof generateText;
  createModel: (input: { gateway: AIGateway; model: string }) => LanguageModel;
  timeoutMs: number;
  maxOutputTokens: number;
  logger: Pick<typeof logger, "error">;
};

function createDefaultModel(input: {
  gateway: AIGateway;
  model: string;
}): LanguageModel {
  if (input.gateway === "openrouter") {
    const provider = createOpenAICompatible({
      name: "openrouter",
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: env.OPENROUTER_API_KEY,
      headers: {
        "HTTP-Referer": env.PUBLIC_BASE_URL,
        "X-Title": "ShipMinutes",
      },
    });
    return provider(input.model);
  }

  if (input.gateway === "ollama") {
    const provider = createOpenAICompatible({
      name: "ollama",
      baseURL: `${env.OLLAMA_BASE_URL.replace(/\/+$/, "")}/v1`,
      apiKey: env.OLLAMA_API_KEY,
    });
    return provider(input.model);
  }

  const provider = createAnthropic({ apiKey: env.ANTHROPIC_API_KEY });
  return provider(input.model);
}

const defaultDeps: AIGatewayDeps = {
  generateText,
  createModel: createDefaultModel,
  timeoutMs: env.AI_TIMEOUT_MS,
  maxOutputTokens: env.AI_MAX_OUTPUT_TOKENS,
  logger,
};

export function createAIGateway(overrides: Partial<AIGatewayDeps> = {}) {
  const deps: AIGatewayDeps = { ...defaultDeps, ...overrides };

  async function generateReport(
    input: GenerateReportInput,
  ): Promise<GenerateReportResult> {
    let result: Awaited<ReturnType<typeof generateText>>;

    try {
      result = await deps.generateText({
        model: deps.createModel({ gateway: input.gateway, model: input.model }),
        system: input.system,
        prompt: input.prompt,
        temperature: 0.2,
        maxOutputTokens: input.maxOutputTokens ?? deps.maxOutputTokens,
        timeout: { totalMs: input.timeoutMs ?? deps.timeoutMs },
      });
    } catch (error) {
      deps.logger.error(
        {
          gateway: input.gateway,
          model: input.model,
          err: (error as Error)?.message ?? String(error),
        },
        "AI report call failed",
      );
      throw error;
    }

    let content: ReportContent;
    try {
      content = parseReportContent(result.text);
    } catch (error) {
      deps.logger.error(
        {
          gateway: input.gateway,
          model: input.model,
          textLength: result.text.length,
          err: (error as Error)?.message ?? String(error),
        },
        "AI report payload rejected",
      );
      throw error;
    }

    return {
      content,
      text: result.text,
      usage: {
        inputTokens: result.usage.inputTokens ?? 0,
        outputTokens: result.usage.outputTokens ?? 0,
      },
    };
  }

  return { generateReport };
}

export const aiGateway = createAIGateway();
