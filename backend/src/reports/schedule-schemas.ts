import { Type } from "@sinclair/typebox";
import type { FastifySchema } from "fastify";
import { ErrorResponse } from "@/shared/typebox";

const GatewaySchema = Type.Union([
  Type.Literal("openrouter"),
  Type.Literal("anthropic"),
  Type.Literal("ollama"),
]);

const NullableGateway = Type.Union([GatewaySchema, Type.Null()]);
const NullableString = Type.Union([Type.String(), Type.Null()]);
const CadenceSchema = Type.Union([
  Type.Literal("daily"),
  Type.Literal("weekly"),
]);

export const ScheduleResponse = Type.Object({
  id: Type.String(),
  projectId: Type.String(),
  owner: Type.String(),
  repo: Type.String(),
  branch: Type.String(),
  cadence: CadenceSchema,
  dayOfWeek: Type.Integer(),
  hourLocal: Type.Integer(),
  timezone: Type.String(),
  enabled: Type.Boolean(),
  gateway: NullableString,
  model: NullableString,
  nextRunAt: Type.String(),
  running: Type.Boolean(),
  lastSuccessAt: NullableString,
  lastError: NullableString,
  createdAt: Type.String(),
  updatedAt: Type.String(),
});

export const ScheduleListResponse = Type.Array(ScheduleResponse);

export const CreateScheduleBody = Type.Object({
  projectId: Type.String({ format: "uuid" }),
  branch: Type.String({ minLength: 1 }),
  cadence: Type.Optional(CadenceSchema),
  dayOfWeek: Type.Optional(Type.Integer({ minimum: 0, maximum: 6 })),
  hourLocal: Type.Optional(Type.Integer({ minimum: 0, maximum: 23 })),
  timezone: Type.Optional(Type.String()),
  enabled: Type.Optional(Type.Boolean()),
  gateway: Type.Optional(NullableGateway),
  model: Type.Optional(NullableString),
});

export const UpdateScheduleBody = Type.Object({
  cadence: Type.Optional(CadenceSchema),
  dayOfWeek: Type.Optional(Type.Integer({ minimum: 0, maximum: 6 })),
  hourLocal: Type.Optional(Type.Integer({ minimum: 0, maximum: 23 })),
  timezone: Type.Optional(Type.String()),
  enabled: Type.Optional(Type.Boolean()),
  gateway: Type.Optional(NullableGateway),
  model: Type.Optional(NullableString),
});

export const ScheduleParams = Type.Object({
  id: Type.String({ format: "uuid" }),
});

export const RunScheduleResponse = Type.Object({
  scheduleId: Type.String(),
  status: Type.Literal("running"),
});

export const ListSchedulesRoute = {
  description: "List report schedules",
  tags: ["schedules"],
  response: { 200: ScheduleListResponse },
} satisfies FastifySchema;

export const CreateScheduleRoute = {
  description: "Create a report schedule",
  tags: ["schedules"],
  body: CreateScheduleBody,
  response: {
    201: ScheduleResponse,
    400: ErrorResponse,
    404: ErrorResponse,
    409: ErrorResponse,
  },
} satisfies FastifySchema;

export const UpdateScheduleRoute = {
  description: "Update a report schedule",
  tags: ["schedules"],
  params: ScheduleParams,
  body: UpdateScheduleBody,
  response: { 200: ScheduleResponse, 400: ErrorResponse, 404: ErrorResponse },
} satisfies FastifySchema;

export const DeleteScheduleRoute = {
  description: "Delete a report schedule",
  tags: ["schedules"],
  params: ScheduleParams,
  response: { 204: Type.Null(), 404: ErrorResponse },
} satisfies FastifySchema;

export const RunScheduleRoute = {
  description: "Run a report schedule now",
  tags: ["schedules"],
  params: ScheduleParams,
  response: {
    202: RunScheduleResponse,
    404: ErrorResponse,
    409: ErrorResponse,
  },
} satisfies FastifySchema;
