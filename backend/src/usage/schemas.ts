import { Type } from "@sinclair/typebox";
import type { FastifySchema } from "fastify";

const NullableString = Type.Union([Type.String(), Type.Null()]);
const NullableInteger = Type.Union([Type.Integer(), Type.Null()]);

export const UsageEventResponse = Type.Object({
  id: Type.String(),
  projectId: NullableString,
  scheduleId: NullableString,
  reportId: NullableString,
  stage: Type.String(),
  gateway: Type.String(),
  model: Type.String(),
  inputTokens: NullableInteger,
  outputTokens: NullableInteger,
  estimatedCostUsd: NullableString,
  createdAt: Type.String(),
});

export const UsageListResponse = Type.Array(UsageEventResponse);

export const UsageQuery = Type.Object({
  projectId: Type.Optional(Type.String({ format: "uuid" })),
  limit: Type.Optional(
    Type.Integer({ minimum: 1, maximum: 200, default: 50 }),
  ),
});

export const UsageTodayQuery = Type.Object({
  projectId: Type.String({ format: "uuid" }),
});

export const UsageTodayResponse = Type.Object({
  tokens: Type.Integer(),
  budget: Type.Integer(),
});

export const ListUsageRoute = {
  description: "List recent usage events",
  tags: ["usage"],
  querystring: UsageQuery,
  response: { 200: UsageListResponse },
} satisfies FastifySchema;

export const GetUsageTodayRoute = {
  description: "Token usage for a project today (UTC)",
  tags: ["usage"],
  querystring: UsageTodayQuery,
  response: { 200: UsageTodayResponse },
} satisfies FastifySchema;
