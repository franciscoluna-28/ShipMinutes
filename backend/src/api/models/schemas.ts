import { Type } from "@sinclair/typebox";
import type { FastifySchema } from "fastify";

export const ModelResponse = Type.Object({
  id: Type.String(),
  name: Type.String(),
  free: Type.Boolean(),
  description: Type.String(),
  provider: Type.String(),
});

export const ModelListResponse = Type.Object({
  models: Type.Array(ModelResponse),
});

export const ListModelsQuery = Type.Object({
  provider: Type.Optional(Type.String()),
  modality: Type.Optional(
    Type.Union([Type.Literal("chat"), Type.Literal("embeddings")]),
  ),
});

export const ListModelsRoute = {
  description: "List available chat models",
  tags: ["models"],
  querystring: ListModelsQuery,
  response: { 200: ModelListResponse },
} satisfies FastifySchema;
