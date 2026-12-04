import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import type { TypeBoxReply, TypeBoxRequest } from "@/shared/fastify";
import { listModels } from "@/api/models/services";
import { ListModelsRoute } from "@/api/models/schemas";

export async function listModelsRoute(
  req: TypeBoxRequest<typeof ListModelsRoute>,
  _reply: TypeBoxReply<typeof ListModelsRoute>,
) {
  return listModels({
    provider: req.query.provider,
    modality: req.query.modality,
  });
}

export const modelRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.get("/models", { schema: ListModelsRoute }, listModelsRoute);
};
