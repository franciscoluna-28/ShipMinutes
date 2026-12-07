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
      NODE_ENV: "test",
      DATABASE_URL: "postgres://postgres:postgres@localhost:5432/shipminutes_test",
      GITHUB_TOKEN: "",
      OPENROUTER_API_KEY: "",
      ANTHROPIC_API_KEY: "",
      AI_GATEWAY: "openrouter",
      AI_MODEL: "",
      HOST: "localhost",
      PORT: "4000",
      CORS_ORIGIN: "*",
      PUBLIC_BASE_URL: "http://localhost:4000",
      AUTH_ENABLED: "false",
    },
  },
});
