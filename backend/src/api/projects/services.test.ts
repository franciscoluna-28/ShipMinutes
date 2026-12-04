import { describe, expect, it, vi } from "vitest";
import { createProjectsService } from "@/api/projects/services";
import { createProjectsStore } from "@/api/projects/store";
import type { GithubClient } from "@/github/client";
import type { ProjectRow } from "@/db/schema";

function makeRow(overrides: Partial<ProjectRow> = {}): ProjectRow {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    owner: "owner",
    repo: "repo",
    defaultBranch: "trunk",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

function makeStore(row: ProjectRow | null) {
  return {
    list: vi.fn(async () => (row ? [row] : [])),
    getById: vi.fn(async (id: string) => (row && row.id === id ? row : null)),
    getByOwnerRepo: vi.fn(async () => row),
    create: vi.fn(async (input: { owner: string; repo: string; defaultBranch: string }) => ({
      ...(row ?? makeRow()),
      ...input,
    })),
    delete: vi.fn(async (id: string) => Boolean(row && row.id === id)),
  } as unknown as ReturnType<typeof createProjectsStore>;
}

function makeGithub(overrides: Partial<GithubClient> = {}): GithubClient {
  return {
    listRepositories: vi.fn(async () => []),
    getRepository: vi.fn(async () => ({
      id: 1,
      owner: "owner",
      name: "repo",
      fullName: "owner/repo",
      defaultBranch: "trunk",
      private: false,
      description: null,
      htmlUrl: "https://github.com/owner/repo",
      updatedAt: null,
    })),
    listBranches: vi.fn(async () => [{ name: "main", sha: "abc" }]),
    verify: vi.fn(async () => ({ login: "tester" })),
    ...overrides,
  };
}

describe("projects service", () => {
  it("normalizes owner and repo when connecting", async () => {
    const row = makeRow();
    const store = makeStore(row);
    const github = makeGithub();
    const service = createProjectsService({ store, github });

    const project = await service.addProject({
      owner: "  Owner ",
      repo: " Repo ",
    });

    expect(github.getRepository).toHaveBeenCalledWith("owner", "repo");
    expect(store.create).toHaveBeenCalledWith({
      owner: "owner",
      repo: "repo",
      defaultBranch: "trunk",
    });
    expect(project.owner).toBe("owner");
    expect(project.repo).toBe("repo");
  });

  it("rejects missing owner or repo", async () => {
    const service = createProjectsService({
      store: makeStore(null),
      github: makeGithub(),
    });

    await expect(service.addProject({ owner: " ", repo: "repo" })).rejects.toThrow(
      "owner and repo are required",
    );
  });

  it("returns 404 when a project is missing", async () => {
    const service = createProjectsService({
      store: makeStore(null),
      github: makeGithub(),
    });

    await expect(
      service.listBranches("11111111-1111-1111-1111-111111111111"),
    ).rejects.toThrow("Project not found");
    await expect(
      service.deleteProject("11111111-1111-1111-1111-111111111111"),
    ).rejects.toThrow("Project not found");
  });

  it("delegates repository discovery", async () => {
    const github = makeGithub();
    const service = createProjectsService({ store: makeStore(null), github });

    await service.listRepositories({ page: 3, perPage: 10 });

    expect(github.listRepositories).toHaveBeenCalledWith({
      page: 3,
      perPage: 10,
    });
  });
});
