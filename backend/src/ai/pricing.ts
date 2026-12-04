export type ModelPrice = {
  inputPerMillion: number;
  outputPerMillion: number;
};

const PRICES: Record<string, ModelPrice> = {
  "openai/gpt-oss-20b:free": { inputPerMillion: 0, outputPerMillion: 0 },
  "openai/gpt-4o-mini": { inputPerMillion: 0.15, outputPerMillion: 0.6 },
  "claude-3-5-haiku-latest": { inputPerMillion: 0.8, outputPerMillion: 4 },
  "llama3.2:1b": { inputPerMillion: 0, outputPerMillion: 0 },
};

export function priceFor(model: string): ModelPrice | null {
  return PRICES[model] ?? null;
}

export function estimateCostUsd(input: {
  model: string;
  inputTokens: number;
  outputTokens: number;
}): number | null {
  const price = priceFor(input.model);
  if (!price) return null;

  const cost =
    (input.inputTokens / 1_000_000) * price.inputPerMillion +
    (input.outputTokens / 1_000_000) * price.outputPerMillion;

  return Number(cost.toFixed(6));
}
