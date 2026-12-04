import { describe, expect, it } from "vitest";
import { estimateCostUsd, priceFor } from "@/ai/pricing";

describe("AI pricing", () => {
  it("prices free models at zero", () => {
    expect(
      estimateCostUsd({
        model: "openai/gpt-oss-20b:free",
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
      }),
    ).toBe(0);
  });

  it("computes a known model cost", () => {
    expect(
      estimateCostUsd({
        model: "openai/gpt-4o-mini",
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
      }),
    ).toBe(0.75);
  });

  it("returns null for unknown models", () => {
    expect(priceFor("unknown/model")).toBeNull();
    expect(
      estimateCostUsd({
        model: "unknown/model",
        inputTokens: 10,
        outputTokens: 10,
      }),
    ).toBeNull();
  });
});
