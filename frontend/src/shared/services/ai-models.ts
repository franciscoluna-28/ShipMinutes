"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/src/shared/api/client";
import { queryKeys } from "@/src/shared/services/keys";
import type { AIModel } from "@/src/shared/types";

export type { AIModel };

export function useModels() {
  const query = useQuery({
    queryKey: queryKeys.models.list,
    queryFn: () =>
      apiFetch<{ models: AIModel[] }>("/api/v1/models?modality=chat"),
  });

  return {
    models: query.data?.models ?? [],
    isLoading: query.isLoading,
    error: query.error ?? null,
  };
}
