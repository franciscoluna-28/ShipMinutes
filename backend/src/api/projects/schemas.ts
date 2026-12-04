import { Type } from "@sinclair/typebox";
import type { FastifySchema } from "fastify";
import { ErrorResponse } from "@/shared/typebox";

export const ProjectResponse = Type.Object({
  id: Type.String(),
  owner: Type.String(),
  repo: Type.String(),
  defaultBranch: Type.String(),
  createdAt: Type.String(),
  updatedAt: Type.String(),
});

export const ProjectListResponse = Type.Array(ProjectResponse);

export const GithubRepoResponse = Type.Object({
  id: Type.Integer(),
  owner: Type.String(),
  name: Type.String(),
  fullName: Type.String(),
  defaultBranch: Type.String(),
  private: Type.Boolean(),
  description: Type.Union([Type.String(), Type.Null()]),
  htmlUrl: Type.String(),
  updatedAt: Type.Union([Type.String(), Type.Null()]),
});

export const GithubRepoListResponse = Type.Array(GithubRepoResponse);

export const BranchResponse = Type.Object({
  name: Type.String(),
  sha: Type.String(),
});

export const BranchListResponse = Type.Array(BranchResponse);

export const GithubReposQuery = Type.Object({
  page: Type.Optional(Type.Integer({ minimum: 1, default: 1 })),
  perPage: Type.Optional(Type.Integer({ minimum: 1, maximum: 100, default: 50 })),
});

export const ProjectParams = Type.Object({
  id: Type.String({ format: "uuid" }),
});

export const AddProjectBody = Type.Object({
  owner: Type.String({ minLength: 1 }),
  repo: Type.String({ minLength: 1 }),
});

export const ListProjectsRoute = {
  description: "List connected projects",
  tags: ["projects"],
  response: { 200: ProjectListResponse },
} satisfies FastifySchema;

export const GetProjectRoute = {
  description: "Get a connected project",
  tags: ["projects"],
  params: ProjectParams,
  response: { 200: ProjectResponse, 404: ErrorResponse },
} satisfies FastifySchema;

export const AddProjectRoute = {
  description: "Connect a GitHub repository",
  tags: ["projects"],
  body: AddProjectBody,
  response: {
    201: ProjectResponse,
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    404: ErrorResponse,
  },
} satisfies FastifySchema;

export const DeleteProjectRoute = {
  description: "Disconnect a project and its reports",
  tags: ["projects"],
  params: ProjectParams,
  response: { 204: Type.Null(), 404: ErrorResponse },
} satisfies FastifySchema;

export const ListProjectBranchesRoute = {
  description: "List branches for a connected project",
  tags: ["projects"],
  params: ProjectParams,
  querystring: GithubReposQuery,
  response: {
    200: BranchListResponse,
    404: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
  },
} satisfies FastifySchema;

export const ListGithubReposRoute = {
  description: "List repositories available to the configured GitHub token",
  tags: ["github"],
  querystring: GithubReposQuery,
  response: {
    200: GithubRepoListResponse,
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
  },
} satisfies FastifySchema;

export const GithubStatusResponse = Type.Object({
  configured: Type.Boolean(),
  login: Type.Union([Type.String(), Type.Null()]),
});

export const GithubStatusRoute = {
  description: "Check the configured GitHub token",
  tags: ["github"],
  response: { 200: GithubStatusResponse },
} satisfies FastifySchema;
