import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    setupFiles: ["./vitest.setup.ts"],
    testTimeout: 30000,
    hookTimeout: 30000,
    env: {
      DB_INTEGRATION: "1",
      NODE_ENV: "test",
      DATABASE_URL:
        process.env.DATABASE_URL ??
        "postgres://shipminutes:shipminutes@localhost:5432/shipminutes",
      GITHUB_TOKEN: "",
      OPENROUTER_API_KEY: "",
      ANTHROPIC_API_KEY: "",
      AI_GATEWAY: "openrouter",
      AI_MODEL: "",
      HOST: "localhost",
      PORT: "4000",
      CORS_ORIGIN: "*",
      PUBLIC_BASE_URL: "http://localhost:4000",
    },
  },
});
