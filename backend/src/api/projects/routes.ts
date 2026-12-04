import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import type { TypeBoxReply, TypeBoxRequest } from "@/shared/fastify";
import { env } from "@/shared/config/env";
import { githubClient } from "@/github/client";
import { projectsService } from "@/api/projects/services";
import {
  AddProjectRoute,
  DeleteProjectRoute,
  GetProjectRoute,
  GithubStatusRoute,
  ListGithubReposRoute,
  ListProjectBranchesRoute,
  ListProjectsRoute,
} from "@/api/projects/schemas";

export async function listProjects(
  _req: TypeBoxRequest<typeof ListProjectsRoute>,
  _reply: TypeBoxReply<typeof ListProjectsRoute>,
) {
  return projectsService.listProjects();
}

export async function getProject(
  req: TypeBoxRequest<typeof GetProjectRoute>,
  _reply: TypeBoxReply<typeof GetProjectRoute>,
) {
  return projectsService.getProject(req.params.id);
}

export async function addProject(
  req: TypeBoxRequest<typeof AddProjectRoute>,
  reply: TypeBoxReply<typeof AddProjectRoute>,
) {
  const project = await projectsService.addProject(req.body);
  reply.code(201);
  return project;
}

export async function deleteProject(
  req: TypeBoxRequest<typeof DeleteProjectRoute>,
  reply: TypeBoxReply<typeof DeleteProjectRoute>,
) {
  await projectsService.deleteProject(req.params.id);
  reply.code(204);
}

export async function listProjectBranches(
  req: TypeBoxRequest<typeof ListProjectBranchesRoute>,
  _reply: TypeBoxReply<typeof ListProjectBranchesRoute>,
) {
  return projectsService.listBranches(req.params.id, {
    page: req.query.page ?? 1,
    perPage: req.query.perPage ?? 50,
  });
}

export async function listGithubRepos(
  req: TypeBoxRequest<typeof ListGithubReposRoute>,
  _reply: TypeBoxReply<typeof ListGithubReposRoute>,
) {
  return projectsService.listRepositories({
    page: req.query.page ?? 1,
    perPage: req.query.perPage ?? 50,
  });
}

export async function getGithubStatus(
  _req: TypeBoxRequest<typeof GithubStatusRoute>,
  _reply: TypeBoxReply<typeof GithubStatusRoute>,
) {
  if (!env.GITHUB_TOKEN) return { configured: false, login: null };

  try {
    const { login } = await githubClient.verify();
    return { configured: true, login };
  } catch {
    return { configured: true, login: null };
  }
}

export const projectRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.get("/projects", { schema: ListProjectsRoute }, listProjects);
  app.get("/projects/:id", { schema: GetProjectRoute }, getProject);
  app.post("/projects", { schema: AddProjectRoute }, addProject);
  app.delete("/projects/:id", { schema: DeleteProjectRoute }, deleteProject);
  app.get(
    "/projects/:id/branches",
    { schema: ListProjectBranchesRoute },
    listProjectBranches,
  );
  app.get("/github/repos", { schema: ListGithubReposRoute }, listGithubRepos);
  app.get("/github/status", { schema: GithubStatusRoute }, getGithubStatus);
};
