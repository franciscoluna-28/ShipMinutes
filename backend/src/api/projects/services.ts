import { httpErrors } from "@/shared/errors";
import {
  githubClient,
  type GithubBranch,
  type GithubClient,
  type GithubRepository,
} from "@/github/client";
import { createProjectsStore, projectsStore } from "@/api/projects/store";
import type { ProjectRow } from "@/db/schema";

export type ProjectDTO = {
  id: string;
  owner: string;
  repo: string;
  defaultBranch: string;
  createdAt: string;
  updatedAt: string;
};

type ProjectsServiceDeps = {
  store: ReturnType<typeof createProjectsStore>;
  github: GithubClient;
};

function toDTO(row: ProjectRow): ProjectDTO {
  return {
    id: row.id,
    owner: row.owner,
    repo: row.repo,
    defaultBranch: row.defaultBranch,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

export function createProjectsService(
  overrides: Partial<ProjectsServiceDeps> = {},
) {
  const deps: ProjectsServiceDeps = {
    store: projectsStore,
    github: githubClient,
    ...overrides,
  };

  async function requireProject(id: string): Promise<ProjectRow> {
    const project = await deps.store.getById(id);
    if (!project) throw httpErrors.notFound("Project not found");
    return project;
  }

  async function listProjects(): Promise<ProjectDTO[]> {
    const rows = await deps.store.list();
    return rows.map(toDTO);
  }

  async function getProject(id: string): Promise<ProjectDTO> {
    return toDTO(await requireProject(id));
  }

  async function addProject(input: {
    owner: string;
    repo: string;
  }): Promise<ProjectDTO> {
    const owner = normalize(input.owner);
    const repo = normalize(input.repo);
    if (!owner || !repo) {
      throw httpErrors.badRequest("owner and repo are required");
    }

    const remote = await deps.github.getRepository(owner, repo);
    const row = await deps.store.create({
      owner,
      repo,
      defaultBranch: remote.defaultBranch || "main",
    });
    return toDTO(row);
  }

  async function deleteProject(id: string): Promise<void> {
    const deleted = await deps.store.delete(id);
    if (!deleted) throw httpErrors.notFound("Project not found");
  }

  async function listBranches(
    id: string,
    input: { page?: number; perPage?: number } = {},
  ): Promise<GithubBranch[]> {
    const project = await requireProject(id);
    return deps.github.listBranches(project.owner, project.repo, input);
  }

  async function listRepositories(input: {
    page?: number;
    perPage?: number;
  } = {}): Promise<GithubRepository[]> {
    return deps.github.listRepositories(input);
  }

  return {
    listProjects,
    getProject,
    addProject,
    deleteProject,
    listBranches,
    listRepositories,
  };
}

export const projectsService = createProjectsService();
