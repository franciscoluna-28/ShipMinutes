import { Type } from "@sinclair/typebox";
import type { FastifySchema } from "fastify";
import { ErrorResponse } from "@/shared/typebox";

const NullableString = Type.Union([Type.String(), Type.Null()]);
const NullableInteger = Type.Union([Type.Integer(), Type.Null()]);

export const ReportItemResponse = Type.Object({
  text: Type.String(),
  commitShas: Type.Array(Type.String()),
});

export const ReportSectionResponse = Type.Object({
  key: Type.Union([
    Type.Literal("shipped"),
    Type.Literal("fixed"),
    Type.Literal("infra"),
    Type.Literal("watch"),
  ]),
  title: Type.String(),
  items: Type.Array(ReportItemResponse),
});

export const ReportContentResponse = Type.Object({
  summary: Type.String(),
  sections: Type.Array(ReportSectionResponse),
});

export const SourceCommitResponse = Type.Object({
  sha: Type.String(),
  author: NullableString,
  committedAt: Type.String(),
  message: Type.String(),
  url: NullableString,
  filesChanged: Type.Array(Type.String()),
  additions: Type.Integer(),
  deletions: Type.Integer(),
});

export const ReportResponse = Type.Object({
  id: Type.String(),
  projectId: Type.String(),
  scheduleId: NullableString,
  owner: Type.String(),
  repo: Type.String(),
  branch: Type.String(),
  periodStart: Type.String(),
  periodEnd: Type.String(),
  content: ReportContentResponse,
  sourceCommits: Type.Array(SourceCommitResponse),
  gateway: Type.String(),
  model: Type.String(),
  inputTokens: NullableInteger,
  outputTokens: NullableInteger,
  estimatedCostUsd: NullableString,
  promptVersion: Type.String(),
  evidenceChars: Type.Integer(),
  commitsScanned: Type.Integer(),
  filesTouched: Type.Integer(),
  commitsIncluded: Type.Integer(),
  createdAt: Type.String(),
});

export const ReportListResponse = Type.Array(ReportResponse);

export const ReportsQuery = Type.Object({
  projectId: Type.Optional(Type.String({ format: "uuid" })),
  limit: Type.Optional(
    Type.Integer({ minimum: 1, maximum: 100, default: 20 }),
  ),
});

export const ReportParams = Type.Object({
  id: Type.String({ format: "uuid" }),
});

export const ListReportsRoute = {
  description: "List generated reports",
  tags: ["reports"],
  querystring: ReportsQuery,
  response: { 200: ReportListResponse },
} satisfies FastifySchema;

export const GetReportRoute = {
  description: "Get a generated report",
  tags: ["reports"],
  params: ReportParams,
  response: { 200: ReportResponse, 404: ErrorResponse },
} satisfies FastifySchema;
