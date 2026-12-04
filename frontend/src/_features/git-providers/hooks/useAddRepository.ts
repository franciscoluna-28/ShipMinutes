"use client";

import { useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/src/shared/api/client";
import { parseRepoUrl } from "@/src/shared/utils/repo-url";
import { useRepositoryFeed } from "@/src/_features/git-providers/services/git-providers-api";
import {
  useCreateProject,
  useProjects,
} from "@/src/_features/projects/services/projects-api";
import type { GitProviderRepositoryItem } from "@/src/shared/types";

export function useAddRepository(
  onProjectSelected: (projectId: string) => void,
) {
  const { mutateAsync: createProject } = useCreateProject();
  const { projects } = useProjects();
  const { repositories, isFetching, error: feedError } = useRepositoryFeed({
    type: "all",
    sort: "updated",
    direction: "desc",
    per_page: 50,
  });

  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  const existingProjectIds = new Set(
    projects.map(
      (project) => `${project.providerOwner}/${project.repositoryName}`,
    ),
  );

  const handleValueChange = (next: string) => {
    setValue(next);
    setError(null);
  };

  const connect = async (owner: string, repo: string) => {
    setConnecting(true);
    try {
      const project = await createProject({ owner, repo });
      onProjectSelected(project.id);
      toast.success(`Connected to ${owner}/${repo}`);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to connect repository"));
    } finally {
      setConnecting(false);
    }
  };

  const connectByRepo = (repo: GitProviderRepositoryItem) => {
    const key = `${repo.owner.login}/${repo.name}`;
    if (existingProjectIds.has(key)) {
      setError("This repository is already connected.");
      return;
    }
    return connect(repo.owner.login, repo.name);
  };

  const connectByUrl = async () => {
    const parsed = parseRepoUrl(value);
    if (!parsed) {
      setError("Enter a valid GitHub URL or owner/repo");
      return;
    }

    setValue("");
    setError(null);
    await connect(parsed.owner, parsed.repo);
  };

  return {
    value,
    onValueChange: handleValueChange,
    error,
    connecting,
    repositories,
    isFetching,
    feedError,
    existingProjectIds,
    connectByRepo,
    connectByUrl,
  };
}
