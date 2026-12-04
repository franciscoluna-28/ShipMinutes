"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/src/shared/api/client";
import { queryKeys } from "@/src/shared/services/keys";
import { useProjects } from "@/src/_features/projects/services/projects-api";
import type {
  Branch,
  GithubRepo,
  GitProviderRepositoryItem,
} from "@/src/shared/types";
import type { GitProviderId } from "@/src/shared/constants";

type RepositoryQuery = {
  type: string;
  sort: string;
  direction: string;
  per_page: number;
};

function mapRepository(repo: GithubRepo): GitProviderRepositoryItem {
  return {
    id: String(repo.id),
    name: repo.name,
    full_name: repo.fullName,
    owner: { login: repo.owner },
    default_branch: repo.defaultBranch,
    private: repo.private,
    description: repo.description,
    provider: "github",
  };
}

export function useRepositoryFeed(_filters: RepositoryQuery) {
  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: queryKeys.githubRepos.list(1),
    queryFn: async () =>
      (
        await apiFetch<GithubRepo[]>("/api/v1/github/repos?page=1&perPage=50")
      ).map(mapRepository),
    retry: false,
  });

  return {
    repositories: data ?? [],
    isLoading,
    isFetching,
    error: error ?? null,
  };
}

export function useBranches(
  owner: string,
  repo: string,
  provider?: GitProviderId,
) {
  const { projects } = useProjects();
  const project = projects.find(
    (item) =>
      item.providerOwner === owner && item.repositoryName === repo,
  );

  const { data, error, isLoading } = useQuery({
    queryKey: queryKeys.branches.list(owner, repo, provider),
    queryFn: () =>
      apiFetch<Branch[]>(
        `/api/v1/projects/${project?.id}/branches?perPage=100`,
      ),
    enabled: !!project,
  });

  return {
    branches: (data ?? []).map((branch) => branch.name),
    defaultBranch: project?.defaultBranch ?? null,
    isLoading,
    error: error ?? null,
  };
}

export type GithubStatus = {
  configured: boolean;
  login: string | null;
};

export function useGithubStatus() {
  const { data, isLoading, error } = useQuery({
    queryKey: queryKeys.githubStatus.all,
    queryFn: () => apiFetch<GithubStatus>("/api/v1/github/status"),
  });

  return {
    status: data ?? null,
    isLoading,
    error: error ?? null,
  };
}
