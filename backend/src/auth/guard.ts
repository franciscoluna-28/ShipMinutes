import type { FastifyReply, FastifyRequest } from "fastify";
import type { AuthConfig } from "@/auth/config";
import { parseCookies } from "@/auth/cookies";
import { verifySession } from "@/auth/token";

/**
 * `onRequest` guard for every protected API route. Runs before validation and
 * handlers, so unauthenticated callers get a 401 rather than a 400 or data.
 */
export function createAuthGuard(config: AuthConfig | null) {
  return async function authGuard(
    req: FastifyRequest,
    reply: FastifyReply,
  ): Promise<unknown> {
    if (!config) return;
    if (req.method === "OPTIONS") return;

    const token = parseCookies(req.headers.cookie)[config.cookieName];
    if (!token || !verifySession(config, token)) {
      return reply.code(401).send({ error: "Unauthorized" });
    }
  };
}
