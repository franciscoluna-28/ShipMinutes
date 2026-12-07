import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import type { TypeBoxReply, TypeBoxRequest } from "@/shared/fastify";
import type { AuthConfig } from "@/auth/config";
import { parseCookies, serializeSessionCookie } from "@/auth/cookies";
import { timingSafeEqualString, verifyPassword } from "@/auth/password";
import { LoginRoute, LogoutRoute, SessionRoute } from "@/auth/schemas";
import { signSession, verifySession } from "@/auth/token";

export function createAuthRoutes(
  config: AuthConfig | null,
): FastifyPluginAsyncTypebox {
  return async (app) => {
    app.post(
      "/auth/login",
      {
        schema: LoginRoute,
        config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
      },
      async (
        req: TypeBoxRequest<typeof LoginRoute>,
        reply: TypeBoxReply<typeof LoginRoute>,
      ) => {
        if (!config) {
          return reply.code(400).send({ error: "Auth is disabled" });
        }

        const userMatches = timingSafeEqualString(config.user, req.body.user);
        const passwordMatches = await verifyPassword(
          req.body.password,
          config.passwordHash,
        );

        if (!userMatches || !passwordMatches) {
          return reply.code(401).send({ error: "Invalid credentials" });
        }

        const token = signSession(config);
        reply.header(
          "set-cookie",
          serializeSessionCookie(config, token, config.ttlSeconds),
        );
        return { user: config.user };
      },
    );

    app.post(
      "/auth/logout",
      { schema: LogoutRoute },
      async (
        _req: TypeBoxRequest<typeof LogoutRoute>,
        reply: TypeBoxReply<typeof LogoutRoute>,
      ) => {
        if (config) {
          reply.header(
            "set-cookie",
            serializeSessionCookie(config, "", 0),
          );
        }
        reply.code(204);
      },
    );

    app.get(
      "/auth/session",
      { schema: SessionRoute },
      async (req: TypeBoxRequest<typeof SessionRoute>) => {
        if (!config) {
          return { enabled: false, authenticated: true, user: null };
        }

        const token = parseCookies(req.headers.cookie)[config.cookieName];
        const authenticated = Boolean(token && verifySession(config, token));
        return {
          enabled: true,
          authenticated,
          user: authenticated ? config.user : null,
        };
      },
    );
  };
}
