import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  SAMPLE_MODE: z
    .preprocess(
      (value) => (value === "" || value === undefined ? "false" : value),
      z.enum(["true", "false"]),
    )
    .transform((value) => value === "true"),
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().default("0.0.0.0"),
  DATABASE_URL: z
    .string()
    .default("postgres://shipminutes:shipminutes@localhost:5432/shipminutes"),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),
  DATABASE_PREPARE: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
  GITHUB_TOKEN: z.string().default(""),
  AI_GATEWAY: z.enum(["openrouter", "anthropic", "ollama"]).default("openrouter"),
  AI_MODEL: z.string().default(""),
  OPENROUTER_API_KEY: z.string().default(""),
  ANTHROPIC_API_KEY: z.string().default(""),
  OLLAMA_BASE_URL: z.string().default("http://localhost:11434"),
  OLLAMA_API_KEY: z.string().default("ollama"),
  PUBLIC_BASE_URL: z
    .string()
    .default("http://localhost:4000")
    .transform((value) => value.replace(/\/+$/, "")),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(120_000),
  AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().positive().default(1500),
  REPORT_MAX_DIFF_CHARS_PER_COMMIT: z.coerce.number().int().positive().default(12_000),
  REPORT_MAX_EVIDENCE_CHARS: z.coerce.number().int().positive().default(60_000),
  REPORT_DAILY_TOKEN_BUDGET: z.coerce.number().int().nonnegative().default(0),
  REPORT_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(60_000),
  REPORT_RETRY_DELAY_MS: z.coerce.number().int().positive().default(300_000),
  REPORT_SHALLOW_DAYS: z.coerce
    .number()
    .int()
    .positive()
    .max(100)
    .default(100),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(240),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  AUTH_ENABLED: z
    .preprocess(
      (value) => (value === "" || value === undefined ? "true" : value),
      z.enum(["true", "false"]),
    )
    .transform((value) => value === "true"),
  AUTH_USER: z.string().default(""),
  AUTH_PASSWORD_HASH: z.string().default(""),
  AUTH_SECRET: z.string().default(""),
  AUTH_SESSION_TTL_HOURS: z.coerce.number().int().positive().default(720),
  AUTH_COOKIE_SECURE: z.preprocess(
    (value) => (value === "" || value === undefined ? undefined : value),
    z.enum(["true", "false"]).optional(),
  ),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

const missing: string[] = [];
if (!parsed.data.GITHUB_TOKEN) missing.push("GITHUB_TOKEN");
if (parsed.data.AI_GATEWAY === "openrouter" && !parsed.data.OPENROUTER_API_KEY) {
  missing.push("OPENROUTER_API_KEY");
}
if (parsed.data.AI_GATEWAY === "anthropic" && !parsed.data.ANTHROPIC_API_KEY) {
  missing.push("ANTHROPIC_API_KEY");
}
if (missing.length > 0) {
  console.warn(`Warning: missing environment variables — ${missing.join(", ")}`);
}

const corsOrigins = parsed.data.CORS_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  ...parsed.data,
  corsOrigins,
  isProduction: parsed.data.NODE_ENV === "production",
};
