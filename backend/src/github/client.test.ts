import { describe, expect, it, vi } from "vitest";
import {
  createGithubClient,
  type GithubRequester,
  type GithubRepository,
} from "@/github/client";

const RAW_REPO = {
  id: 42,
  name: "repo",
  full_name: "Owner/repo",
  owner: { login: "Owner" },
  default_branch: "trunk",
  private: false,
  description: "A repo",
  html_url: "https://github.com/Owner/repo",
  updated_at: "2026-01-01T00:00:00Z",
};

describe("github client", () => {
  it("lists and maps repositories", async () => {
    const requester: GithubRequester = vi.fn(async () => ({
      data: [RAW_REPO],
    }));
    const client = createGithubClient({ token: "token", requester });

    const repos = await client.listRepositories({ page: 2, perPage: 25 });

    expect(requester).toHaveBeenCalledWith("GET /user/repos", {
      affiliation: "owner,collaborator,organization_member",
      sort: "updated",
      per_page: 25,
      page: 2,
    });
    expect(repos).toEqual<GithubRepository[]>([
      {
        id: 42,
        owner: "Owner",
        name: "repo",
        fullName: "Owner/repo",
        defaultBranch: "trunk",
        private: false,
        description: "A repo",
        htmlUrl: "https://github.com/Owner/repo",
        updatedAt: "2026-01-01T00:00:00Z",
      },
    ]);
  });

  it("maps a missing repository to 404", async () => {
    const error = new Error("not found") as Error & { status: number };
    error.status = 404;
    const requester: GithubRequester = vi.fn(async () => {
      throw error;
    });
    const client = createGithubClient({ token: "token", requester });

    await expect(client.getRepository("owner", "missing")).rejects.toThrow(
      "GitHub repository not found.",
    );
  });

  it("maps branches", async () => {
    const requester: GithubRequester = vi.fn(async () => ({
      data: [{ name: "main", commit: { sha: "abc" } }],
    }));
    const client = createGithubClient({ token: "token", requester });

    await expect(
      client.listBranches("owner", "repo", { page: 1, perPage: 10 }),
    ).resolves.toEqual([{ name: "main", sha: "abc" }]);
  });

  it("requires a token to list the viewer's repositories", async () => {
    const client = createGithubClient({ token: "" });

    await expect(client.listRepositories()).rejects.toThrow(
      "GITHUB_TOKEN is required",
    );
  });
});
