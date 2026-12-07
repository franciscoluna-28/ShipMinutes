import helmet from "@fastify/helmet";
import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import type { AuthConfig } from "@/auth/config";
import { createAuthGuard } from "@/auth/guard";
import { createAuthRoutes } from "@/auth/routes";
import type { FastifyTypeBox } from "@/shared/fastify";
import { systemRoutes } from "@/api/system/routes";
import { projectRoutes } from "@/api/projects/routes";
import {
  publicReportRoutes,
  reportRoutes,
} from "@/reports/routes";
import { scheduleRoutes } from "@/reports/schedule-routes";
import { usageRoutes } from "@/usage/routes";
import { modelRoutes } from "@/api/models/routes";

function createApiV1(auth: AuthConfig | null): FastifyPluginAsyncTypebox {
  return async (api) => {
    await api.register(helmet);

    // Public API surface: sign-in/session and health.
    await api.register(createAuthRoutes(auth));
    await api.register(systemRoutes);

    // Everything else requires a valid session cookie.
    await api.register(async (secure) => {
      secure.addHook("onRequest", createAuthGuard(auth));
      await secure.register(projectRoutes);
      await secure.register(reportRoutes);
      await secure.register(scheduleRoutes);
      await secure.register(usageRoutes);
      await secure.register(modelRoutes);
    });
  };
}

export async function registerRoutes(
  app: FastifyTypeBox,
  auth: AuthConfig | null,
) {
  await app.register(publicReportRoutes);
  await app.register(createApiV1(auth), { prefix: "/api/v1" });
}
