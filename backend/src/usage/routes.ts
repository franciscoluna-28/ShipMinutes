import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import type { TypeBoxReply, TypeBoxRequest } from "@/shared/fastify";
import { env } from "@/shared/config/env";
import { usageService } from "@/usage/service";
import type { UsageEventRow } from "@/db/schema";
import {
  GetUsageTodayRoute,
  ListUsageRoute,
} from "@/usage/schemas";

function toDTO(row: UsageEventRow) {
  return {
    id: row.id,
    projectId: row.projectId,
    scheduleId: row.scheduleId,
    reportId: row.reportId,
    stage: row.stage,
    gateway: row.gateway,
    model: row.model,
    inputTokens: row.inputTokens,
    outputTokens: row.outputTokens,
    estimatedCostUsd: row.estimatedCostUsd,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listUsage(
  req: TypeBoxRequest<typeof ListUsageRoute>,
  _reply: TypeBoxReply<typeof ListUsageRoute>,
) {
  const rows = await usageService.list({
    projectId: req.query.projectId,
    limit: req.query.limit ?? 50,
  });
  return rows.map(toDTO);
}

export async function getUsageToday(
  req: TypeBoxRequest<typeof GetUsageTodayRoute>,
  _reply: TypeBoxReply<typeof GetUsageTodayRoute>,
) {
  const tokens = await usageService.tokensToday(req.query.projectId);
  return { tokens, budget: env.REPORT_DAILY_TOKEN_BUDGET };
}

export const usageRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.get("/usage", { schema: ListUsageRoute }, listUsage);
  app.get("/usage/today", { schema: GetUsageTodayRoute }, getUsageToday);
};
