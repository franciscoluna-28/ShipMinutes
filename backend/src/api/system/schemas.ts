import { Type } from "@sinclair/typebox";
import type { FastifySchema } from "fastify";

export const HealthResponse = Type.Object({
  status: Type.Literal("ok"),
});

export const HealthReadyResponse = Type.Object({
  status: Type.Union([Type.Literal("ok"), Type.Literal("error")]),
});

export const HealthRoute = {
  description: "Health check endpoint",
  tags: ["health"],
  response: { 200: HealthResponse },
} satisfies FastifySchema;

export const HealthReadyRoute = {
  description: "Readiness check (verifies the database connection)",
  tags: ["health"],
  response: { 200: HealthReadyResponse, 503: HealthReadyResponse },
} satisfies FastifySchema;
