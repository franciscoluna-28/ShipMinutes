"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/src/shared/api/client";
import { queryKeys } from "@/src/shared/services/keys";
import type { Project as ApiProject } from "@/src/shared/types";

export type Project = {
  id: string;
  gitProvider: "github";
  providerProjectId: string;
  providerOwner: string;
  repositoryName: string;
  defaultBranch: string;
  indexedBranches: string[];
  createdAt: string;
  updatedAt: string;
};

function mapProject(project: ApiProject): Project {
  return {
    id: project.id,
    gitProvider: "github",
    providerProjectId: `${project.owner}/${project.repo}`,
    providerOwner: project.owner,
    repositoryName: project.repo,
    defaultBranch: project.defaultBranch,
    indexedBranches: [],
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export function useProjects() {
  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: queryKeys.projects.list,
    queryFn: async () =>
      (await apiFetch<ApiProject[]>("/api/v1/projects")).map(mapProject),
  });

  return {
    projects: data ?? [],
    isLoading,
    isFetching,
    error: error ?? null,
    hasError: !!error,
  };
}

export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { owner: string; repo: string }) =>
      apiFetch<ApiProject>("/api/v1/projects", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.githubRepos.all });
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<void>(`/api/v1/projects/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.reports.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.reportSchedules.all,
      });
      toast.success("Repository removed");
    },
    onError: (error) => {
      toast.error(errorMessage(error, "Failed to remove repository"));
    },
  });
}
