import { describe, expect, it } from "vitest";
import { defaultModelFor, resolveAIModel } from "@/ai/providers";

describe("AI provider resolution", () => {
  it("uses the requested gateway and its default model", () => {
    expect(resolveAIModel({ gateway: "anthropic" })).toEqual({
      gateway: "anthropic",
      model: defaultModelFor("anthropic"),
    });
  });

  it("prefers an explicit model", () => {
    expect(
      resolveAIModel({ gateway: "openrouter", model: "vendor/model" }),
    ).toEqual({ gateway: "openrouter", model: "vendor/model" });
  });

  it("falls back to the default gateway", () => {
    expect(resolveAIModel()).toEqual({
      gateway: "openrouter",
      model: defaultModelFor("openrouter"),
    });
  });

  it("rejects unknown gateways", () => {
    expect(() => resolveAIModel({ gateway: "unknown" })).toThrow(
      "Unsupported AI gateway",
    );
  });
});
