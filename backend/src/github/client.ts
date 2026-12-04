import { Octokit } from "@octokit/core";
import { retry } from "@octokit/plugin-retry";
import { env } from "@/shared/config/env";
import { httpErrors } from "@/shared/errors";

const OctokitWithRetry = Octokit.plugin(retry);

export type GithubRepository = {
  id: number;
  owner: string;
  name: string;
  fullName: string;
  defaultBranch: string;
  private: boolean;
  description: string | null;
  htmlUrl: string;
  updatedAt: string | null;
};

export type GithubBranch = {
  name: string;
  sha: string;
};

export type GithubRequester = (
  route: string,
  params?: Record<string, unknown>,
) => Promise<{ data: unknown }>;

type RawRepository = {
  id: number;
  name: string;
  full_name: string;
  owner: { login: string } | null;
  default_branch: string;
  private: boolean;
  description: string | null;
  html_url: string;
  updated_at: string | null;
};

type RawBranch = {
  name: string;
  commit: { sha: string };
};

function toRepository(raw: RawRepository): GithubRepository {
  return {
    id: raw.id,
    owner: raw.owner?.login ?? raw.full_name.split("/")[0] ?? "",
    name: raw.name,
    fullName: raw.full_name,
    defaultBranch: raw.default_branch,
    private: raw.private,
    description: raw.description,
    htmlUrl: raw.html_url,
    updatedAt: raw.updated_at,
  };
}

function toBranch(raw: RawBranch): GithubBranch {
  return { name: raw.name, sha: raw.commit.sha };
}

function toHttpError(error: unknown): never {
  const status = (error as { status?: number }).status;
  if (status === 401) {
    throw httpErrors.unauthorized("GitHub token is invalid or missing.");
  }
  if (status === 403) {
    throw httpErrors.forbidden(
      "GitHub rejected the request (rate limit or missing permissions).",
    );
  }
  if (status === 404) {
    throw httpErrors.notFound("GitHub repository not found.");
  }
  throw error;
}

function createRequester(token: string): GithubRequester {
  const octokit = new OctokitWithRetry({ auth: token || undefined });
  const request = octokit.request.bind(octokit);
  return (route, params) =>
    request(route as never, params as never) as Promise<{ data: unknown }>;
}

export type GithubClient = {
  listRepositories(input?: {
    page?: number;
    perPage?: number;
  }): Promise<GithubRepository[]>;
  getRepository(owner: string, repo: string): Promise<GithubRepository>;
  listBranches(
    owner: string,
    repo: string,
    input?: { page?: number; perPage?: number },
  ): Promise<GithubBranch[]>;
  verify(): Promise<{ login: string }>;
};

export function createGithubClient(
  options: { token?: string; requester?: GithubRequester } = {},
): GithubClient {
  const token = options.token ?? env.GITHUB_TOKEN;
  const request = options.requester ?? createRequester(token);

  async function call<T>(fn: () => Promise<{ data: unknown }>): Promise<T> {
    try {
      const { data } = await fn();
      return data as T;
    } catch (error) {
      return toHttpError(error);
    }
  }

  return {
    async listRepositories({ page = 1, perPage = 50 } = {}) {
      if (!token && !options.requester) {
        throw httpErrors.badRequest(
          "GITHUB_TOKEN is required to list repositories.",
        );
      }
      const data = await call<RawRepository[]>(() =>
        request("GET /user/repos", {
          affiliation: "owner,collaborator,organization_member",
          sort: "updated",
          per_page: perPage,
          page,
        }),
      );
      return data.map(toRepository);
    },

    async getRepository(owner, repo) {
      const data = await call<RawRepository>(() =>
        request("GET /repos/{owner}/{repo}", { owner, repo }),
      );
      return toRepository(data);
    },

    async listBranches(owner, repo, { page = 1, perPage = 100 } = {}) {
      const data = await call<RawBranch[]>(() =>
        request("GET /repos/{owner}/{repo}/branches", {
          owner,
          repo,
          per_page: perPage,
          page,
        }),
      );
      return data.map(toBranch);
    },

    async verify() {
      const data = await call<{ login: string }>(() =>
        request("GET /user"),
      );
      return { login: data.login };
    },
  };
}

export const githubClient = createGithubClient();
