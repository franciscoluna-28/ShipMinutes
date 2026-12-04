import helmet from "@fastify/helmet";
import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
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

const apiV1: FastifyPluginAsyncTypebox = async (api) => {
  await api.register(helmet);
  await api.register(systemRoutes);
  await api.register(projectRoutes);
  await api.register(reportRoutes);
  await api.register(scheduleRoutes);
  await api.register(usageRoutes);
  await api.register(modelRoutes);
};

export async function registerRoutes(app: FastifyTypeBox) {
  await app.register(publicReportRoutes);
  await app.register(apiV1, { prefix: "/api/v1" });
}
