import { describe, expect, it, vi } from "vitest";
import type { generateText, LanguageModel } from "ai";
import { createAIGateway } from "@/ai/gateway";

const CONTENT = { summary: "A small week.", sections: [] };

function makeGateway(
  generate: ReturnType<typeof vi.fn>,
  options: { loggerError?: ReturnType<typeof vi.fn> } = {},
) {
  const createModel = vi.fn(() => ({}) as LanguageModel);
  const logger = {
    error: options.loggerError ?? vi.fn(),
  } as unknown as Pick<typeof import("@/shared/logger").logger, "error">;

  return createAIGateway({
    generateText: generate as unknown as typeof generateText,
    createModel,
    logger,
    timeoutMs: 1000,
    maxOutputTokens: 500,
  });
}

describe("AI gateway", () => {
  it("generates a parsed report and returns usage", async () => {
    const generate = vi.fn(async () => ({
      text: JSON.stringify(CONTENT),
      usage: { inputTokens: 12, outputTokens: 7 },
    }));
    const gateway = makeGateway(generate);

    const result = await gateway.generateReport({
      gateway: "openrouter",
      model: "vendor/model",
      system: "system",
      prompt: "prompt",
    });

    expect(result.content).toEqual(CONTENT);
    expect(result.usage).toEqual({ inputTokens: 12, outputTokens: 7 });
    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({
        system: "system",
        prompt: "prompt",
        temperature: 0.2,
        maxOutputTokens: 500,
        timeout: { totalMs: 1000 },
        providerOptions: { openrouter: { reasoningEffort: "none" } },
      }),
    );
  });

  it("rejects an empty response with the finish reason", async () => {
    const loggerError = vi.fn();
    const generate = vi.fn(async () => ({
      text: "",
      finishReason: "length",
      usage: { inputTokens: 1, outputTokens: 1500 },
    }));
    const gateway = makeGateway(generate, { loggerError });

    await expect(
      gateway.generateReport({
        gateway: "openrouter",
        model: "vendor/model",
        system: "system",
        prompt: "prompt",
      }),
    ).rejects.toThrow("AI returned no content");

    expect(loggerError).toHaveBeenCalled();
  });

  it("rejects a malformed payload", async () => {
    const loggerError = vi.fn();
    const generate = vi.fn(async () => ({
      text: "not json",
      usage: { inputTokens: 1, outputTokens: 1 },
    }));
    const gateway = makeGateway(generate, { loggerError });

    await expect(
      gateway.generateReport({
        gateway: "openrouter",
        model: "vendor/model",
        system: "system",
        prompt: "prompt",
      }),
    ).rejects.toThrow("did not contain a JSON object");

    expect(loggerError).toHaveBeenCalled();
  });

  it("rethrows provider failures", async () => {
    const loggerError = vi.fn();
    const generate = vi.fn(async () => {
      throw new Error("upstream down");
    });
    const gateway = makeGateway(generate, { loggerError });

    await expect(
      gateway.generateReport({
        gateway: "anthropic",
        model: "claude",
        system: "system",
        prompt: "prompt",
      }),
    ).rejects.toThrow("upstream down");

    expect(loggerError).toHaveBeenCalled();
  });
});
