import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import type { TypeBoxReply, TypeBoxRequest } from "@/shared/fastify";
import { checkDatabase } from "@/api/system/services";
import { HealthReadyRoute, HealthRoute } from "@/api/system/schemas";

export async function health(
  _req: TypeBoxRequest<typeof HealthRoute>,
  _reply: TypeBoxReply<typeof HealthRoute>,
) {
  return { status: "ok" as const };
}

export async function ready(
  _req: TypeBoxRequest<typeof HealthReadyRoute>,
  reply: TypeBoxReply<typeof HealthReadyRoute>,
) {
  const ok = await checkDatabase();
  if (!ok) {
    reply.code(503);
    return { status: "error" as const };
  }
  return { status: "ok" as const };
}

export const systemRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.get("/health", { schema: HealthRoute }, health);
  app.get("/health/ready", { schema: HealthReadyRoute }, ready);
};
