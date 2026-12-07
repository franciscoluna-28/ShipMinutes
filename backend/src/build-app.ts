import type { FastifyTypeBox } from "@/shared/fastify";
import { resolveAuthConfig, type AuthConfig } from "@/auth/config";
import { createServer } from "@/startup/create-server";
import { registerRoutes } from "@/startup/register-routes";

export type BuildAppOptions = {
  instance?: FastifyTypeBox;
  /**
   * Override auth config. `null` disables auth entirely (tests only).
   * When omitted, config is resolved from env and auth is required by default.
   */
  auth?: AuthConfig | null;
};

/**
 * Public factory used by `main.ts`, the Vercel entrypoint, and tests.
 * Server composition and route registration are split so feature work does not
 * have to edit Fastify setup or unrelated route groups.
 */
export async function buildApp(options: BuildAppOptions = {}) {
  const auth =
    "auth" in options ? (options.auth ?? null) : resolveAuthConfig();
  const app = await createServer(options.instance);
  await registerRoutes(app, auth);
  return app;
}
