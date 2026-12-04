import { env } from "@/shared/config/env";

export type ApiModel = {
  id: string;
  name: string;
  free: boolean;
  description: string;
  provider: string;
};

const CLAUDE_MODELS: ApiModel[] = [
  {
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    free: false,
    description: "",
    provider: "anthropic",
  },
  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    free: false,
    description: "",
    provider: "anthropic",
  },
  {
    id: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    free: false,
    description: "",
    provider: "anthropic",
  },
  {
    id: "claude-3-5-haiku-latest",
    name: "Claude 3.5 Haiku (legacy)",
    free: false,
    description: "",
    provider: "anthropic",
  },
];

const OPENROUTER_FALLBACK: ApiModel[] = [
  {
    id: "openai/gpt-oss-20b:free",
    name: "GPT-OSS-20B",
    free: true,
    description: "",
    provider: "openrouter",
  },
  {
    id: "nvidia/nemotron-3-super-120b-a12b:free",
    name: "Nemotron 3 Super",
    free: true,
    description: "",
    provider: "openrouter",
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b:free",
    name: "Nemotron 3 Ultra",
    free: true,
    description: "",
    provider: "openrouter",
  },
  {
    id: "inclusionai/ling-3.0-flash:free",
    name: "Ling 3.0 Flash",
    free: true,
    description: "",
    provider: "openrouter",
  },
  {
    id: "cohere/north-mini-code:free",
    name: "North Mini Code",
    free: true,
    description: "",
    provider: "openrouter",
  },
  {
    id: "google/gemma-4-31b-it",
    name: "Gemma 4 31B",
    free: false,
    description: "",
    provider: "openrouter",
  },
];

const POPULAR_OPENROUTER_MODELS: ApiModel[] = [
  {
    id: "openai/gpt-6.2-astra-pro",
    name: "OpenAI: GPT-6.2 Astra Pro",
    free: false,
    description: "",
    provider: "openrouter",
  },
  {
    id: "openai/gpt-6.2-astra",
    name: "OpenAI: GPT-6.2 Astra",
    free: false,
    description: "",
    provider: "openrouter",
  },
  {
    id: "anthropic/claude-fable-5.2",
    name: "Anthropic: Claude Fable 5.2",
    free: false,
    description: "",
    provider: "openrouter",
  },
  {
    id: "anthropic/claude-haiku-5.5",
    name: "Anthropic: Claude Haiku 5.5",
    free: false,
    description: "",
    provider: "openrouter",
  },
  {
    id: "google/gemini-4-neon",
    name: "Google: Gemini 4 Neon",
    free: false,
    description: "",
    provider: "openrouter",
  },
  {
    id: "google/gemini-4-hydrogen",
    name: "Google: Gemini 4 Hydrogen",
    free: false,
    description: "",
    provider: "openrouter",
  },
  {
    id: "deepseek/deepseek-v4.1-flash",
    name: "DeepSeek: DeepSeek V4.1 Flash",
    free: false,
    description: "",
    provider: "openrouter",
  },
  {
    id: "x-ai/grok-4.7",
    name: "xAI: Grok 4.7",
    free: false,
    description: "",
    provider: "openrouter",
  },
  {
    id: "meta-llama/llama-4-maverick",
    name: "Meta: Llama 4 Maverick",
    free: false,
    description: "",
    provider: "openrouter",
  },
  {
    id: "qwen/qwen4-max",
    name: "Qwen: Qwen4 Max",
    free: false,
    description: "",
    provider: "openrouter",
  },
  {
    id: "mistralai/mistral-large-4-0",
    name: "Mistral: Mistral Large 4",
    free: false,
    description: "",
    provider: "openrouter",
  },
  {
    id: "moonshotai/kimi-k3.1-pro",
    name: "MoonshotAI: Kimi K3.1 Pro",
    free: false,
    description: "",
    provider: "openrouter",
  },
  {
    id: "z-ai/glm-5.4",
    name: "Z.ai: GLM 5.4",
    free: false,
    description: "",
    provider: "openrouter",
  },
  {
    id: "minimax/minimax-m4",
    name: "MiniMax: MiniMax M4",
    free: false,
    description: "",
    provider: "openrouter",
  },
];

const POPULAR_OPENROUTER_IDS = new Set(
  POPULAR_OPENROUTER_MODELS.map((model) => model.id),
);

const EMBEDDING_MODEL_NAME = /(embed|bge|minilm|mxbai|nomic|e5|gte)/i;

function isFree(pricing: unknown): boolean {
  if (!pricing || typeof pricing !== "object") return true;
  const record = pricing as { prompt?: unknown; completion?: unknown };
  return Number(record.prompt) === 0 && Number(record.completion) === 0;
}

async function fetchOpenRouterModels(): Promise<ApiModel[]> {
  try {
    const response = await fetch("https://openrouter.ai/api/v1/models", {
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) {
      return [...POPULAR_OPENROUTER_MODELS, ...OPENROUTER_FALLBACK];
    }

    const body = (await response.json()) as {
      data?: Array<{
        id?: unknown;
        name?: unknown;
        description?: unknown;
        pricing?: unknown;
      }>;
    };

    const models = new Map<string, ApiModel>();
    for (const model of body.data ?? []) {
      if (typeof model.id !== "string" || model.id.length === 0) continue;
      const free = isFree(model.pricing);
      if (!free && !POPULAR_OPENROUTER_IDS.has(model.id)) continue;
      models.set(model.id, {
        id: model.id,
        name:
          typeof model.name === "string" && model.name.length > 0
            ? model.name
            : model.id,
        free,
        description:
          typeof model.description === "string" ? model.description : "",
        provider: "openrouter",
      });
    }

    if (models.size === 0) {
      return [...POPULAR_OPENROUTER_MODELS, ...OPENROUTER_FALLBACK];
    }

    for (const fallback of [
      ...POPULAR_OPENROUTER_MODELS,
      ...OPENROUTER_FALLBACK,
    ]) {
      if (!models.has(fallback.id)) models.set(fallback.id, fallback);
    }

    const popularOrder = new Map(
      POPULAR_OPENROUTER_MODELS.map((model, index) => [model.id, index]),
    );
    return [...models.values()].sort(
      (a, b) =>
        (popularOrder.get(a.id) ?? 9999) - (popularOrder.get(b.id) ?? 9999),
    );
  } catch {
    return [...POPULAR_OPENROUTER_MODELS, ...OPENROUTER_FALLBACK];
  }
}

async function fetchOllamaModels(): Promise<ApiModel[]> {
  try {
    const baseUrl = env.OLLAMA_BASE_URL.replace(/\/+$/, "");
    const response = await fetch(`${baseUrl}/api/tags`, {
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return [];

    const body = (await response.json()) as {
      models?: Array<{
        name?: unknown;
        model?: unknown;
        details?: {
          parameter_size?: unknown;
          quantization_level?: unknown;
        };
      }>;
    };

    return (body.models ?? [])
      .map((model) => {
        const raw = String(model.name ?? model.model ?? "").replace(
          /:latest$/,
          "",
        );
        return {
          id: raw,
          name: raw,
          free: true,
          description: [
            model.details?.parameter_size,
            model.details?.quantization_level,
          ]
            .filter((value) => typeof value === "string" && value.length > 0)
            .join(" · "),
          provider: "ollama",
        } satisfies ApiModel;
      })
      .filter(
        (model) => model.id.length > 0 && !EMBEDDING_MODEL_NAME.test(model.id),
      );
  } catch {
    return [];
  }
}

export async function listModels(input: {
  provider?: string;
  modality?: "chat" | "embeddings";
}): Promise<{ models: ApiModel[] }> {
  if (input.modality === "embeddings") return { models: [] };

  if (input.provider === "anthropic") {
    return { models: CLAUDE_MODELS };
  }
  if (input.provider === "openrouter") {
    return { models: await fetchOpenRouterModels() };
  }
  if (input.provider === "ollama") {
    return { models: await fetchOllamaModels() };
  }

  const [openrouter, ollama] = await Promise.all([
    fetchOpenRouterModels(),
    fetchOllamaModels(),
  ]);

  return { models: [...CLAUDE_MODELS, ...openrouter, ...ollama] };
}
