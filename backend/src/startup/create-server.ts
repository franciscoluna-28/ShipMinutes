import { randomUUID } from "node:crypto";
import Fastify from "fastify";
import type { FastifyError } from "fastify";
import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { fastifyRequestContext } from "@fastify/request-context";
import sensible from "@fastify/sensible";
import compress from "@fastify/compress";
import { env } from "@/shared/config/env";
import type { FastifyTypeBox } from "@/shared/fastify";

export async function createServer(
  instance?: FastifyTypeBox,
): Promise<FastifyTypeBox> {
  const app =
    instance ??
    Fastify({
      logger: { level: env.LOG_LEVEL },
      genReqId: () => randomUUID(),
      requestIdHeader: "x-request-id",
    }).withTypeProvider<TypeBoxTypeProvider>();

  await app.register(fastifyRequestContext, {
    defaultStoreValues: (req) => ({ reqId: req.id }),
  });

  await app.register(sensible);
  await app.register(compress, { global: true });

  app.addHook("onRequest", (req, reply, done) => {
    reply.header("x-request-id", req.id);
    done();
  });

  app.setErrorHandler<FastifyError>((error, request, reply) => {
    if (error.validation) {
      return reply.status(400).send({ error: "Invalid request parameters" });
    }

    const statusCode =
      typeof error.statusCode === "number" &&
      error.statusCode >= 400 &&
      error.statusCode <= 599
        ? error.statusCode
        : 500;

    if (statusCode >= 500) {
      request.log.error({ err: error }, "request failed");
      return reply.status(statusCode).send({ error: "Internal Server Error" });
    }

    return reply
      .status(statusCode)
      .send({ error: error.message || "Request failed" });
  });

  app.setNotFoundHandler((_request, reply) => {
    return reply.status(404).send({ error: "Not Found" });
  });

  const hasWildcardOrigin = env.corsOrigins.includes("*");
  await app.register(cors, {
    origin:
      env.corsOrigins.length <= 1
        ? (env.corsOrigins[0] ?? false)
        : env.corsOrigins,
    methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE"],
    // Cookies cannot be used with a wildcard origin.
    credentials: !hasWildcardOrigin,
  });

  await app.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: "1 minute",
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: "ShipMinutes API",
        version: "v1",
        description: "Scheduled shipping digests for software teams",
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: "/docs",
  });

  return app;
}
