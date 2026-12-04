"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/src/shared/api/client";
import { queryKeys } from "@/src/shared/services/keys";
import { cadenceSummary } from "@/src/_features/reports/lib/time";
import { useModelStore } from "@/src/store/ai-model";
import type { Report, ReportContent, Schedule } from "@/src/shared/types";

export type ChatCitation = {
  commitSha: string;
  commitMessage: string;
  summary?: string;
  author: string | null;
  committedAt: string;
  filesChanged: string[];
  commitUrl: string | null;
};

export type ReportSchedule = {
  id: string;
  projectId: string;
  branch: string;
  cadence: "daily" | "weekly";
  dayOfWeek: number;
  hour: number;
  timezone: string;
  enabled: boolean;
  nextRunAt: string;
  lastRunAt: string | null;
  lastSuccessAt: string | null;
  lastStatus: "idle" | "running" | "succeeded" | "failed";
  lastError: string | null;
  providerOwner: string;
  repositoryName: string;
  gitProvider: "github";
  createdAt: string;
  updatedAt: string;
};

export type ReportSummary = {
  id: string;
  projectId: string;
  branch: string;
  providerOwner: string;
  repositoryName: string;
  gitProvider: "github";
  summary: string;
  provider: string | null;
  model: string | null;
  periodStart: string;
  periodEnd: string;
  commitsScanned: number;
  filesTouched: number;
  commitsIncluded: number;
  createdAt: string;
};

export type ReportDetail = ReportSummary & {
  sourceCommits: ChatCitation[];
};

export type CreateReportScheduleInput = {
  projectId: string;
  branch: string;
  cadence?: "daily" | "weekly";
  dayOfWeek?: number;
  hour?: number;
  timezone?: string;
};

export type UpdateReportScheduleInput = {
  cadence?: "daily" | "weekly";
  dayOfWeek?: number;
  hour?: number;
  timezone?: string;
  gateway?: string | null;
  model?: string | null;
};

function contentToMarkdown(content: ReportContent): string {
  const lines = [content.summary, ""];
  for (const section of content.sections) {
    lines.push(`## ${section.title}`, "");
    for (const item of section.items) {
      lines.push(`- ${item.text}`);
    }
    lines.push("");
  }
  return lines.join("\n").trim();
}

function mapSchedule(schedule: Schedule): ReportSchedule {
  const lastStatus: ReportSchedule["lastStatus"] = schedule.running
    ? "running"
    : schedule.lastError
      ? "failed"
      : schedule.lastSuccessAt
        ? "succeeded"
        : "idle";

  return {
    id: schedule.id,
    projectId: schedule.projectId,
    branch: schedule.branch,
    cadence: schedule.cadence,
    dayOfWeek: schedule.dayOfWeek,
    hour: schedule.hourLocal,
    timezone: schedule.timezone,
    enabled: schedule.enabled,
    nextRunAt: schedule.nextRunAt,
    lastRunAt: schedule.lastSuccessAt,
    lastSuccessAt: schedule.lastSuccessAt,
    lastStatus,
    lastError: schedule.lastError,
    providerOwner: schedule.owner,
    repositoryName: schedule.repo,
    gitProvider: "github",
    createdAt: schedule.createdAt,
    updatedAt: schedule.updatedAt,
  };
}

function mapReport(report: Report): ReportSummary {
  return {
    id: report.id,
    projectId: report.projectId,
    branch: report.branch,
    providerOwner: report.owner,
    repositoryName: report.repo,
    gitProvider: "github",
    summary: contentToMarkdown(report.content),
    provider: report.gateway,
    model: report.model,
    periodStart: report.periodStart,
    periodEnd: report.periodEnd,
    commitsScanned: report.commitsScanned,
    filesTouched: report.filesTouched,
    commitsIncluded: report.commitsIncluded,
    createdAt: report.createdAt,
  };
}

function mapReportDetail(report: Report): ReportDetail {
  return {
    ...mapReport(report),
    sourceCommits: report.sourceCommits.map((commit) => ({
      commitSha: commit.sha,
      commitMessage: commit.message,
      author: commit.author,
      committedAt: commit.committedAt,
      filesChanged: commit.filesChanged,
      commitUrl: commit.url,
    })),
  };
}

export function useReportSchedules() {
  const query = useQuery({
    queryKey: queryKeys.reportSchedules.list,
    queryFn: async () =>
      (await apiFetch<Schedule[]>("/api/v1/reports/schedules")).map(
        mapSchedule,
      ),
    refetchInterval: (query) => {
      const schedules = query.state.data ?? [];
      return schedules.some((schedule) => schedule.lastStatus === "running")
        ? 3000
        : false;
    },
  });

  return {
    schedules: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}

export function useReports(limit = 20) {
  const query = useQuery({
    queryKey: queryKeys.reports.list,
    queryFn: async () =>
      (
        await apiFetch<Report[]>(`/api/v1/reports?limit=${limit}`)
      ).map(mapReport),
  });

  return {
    reports: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}

export function useReport(id: string | null) {
  const query = useQuery({
    queryKey: queryKeys.reports.detail(id ?? ""),
    queryFn: async () =>
      mapReportDetail(await apiFetch<Report>(`/api/v1/reports/${id}`)),
    enabled: !!id,
  });

  return {
    report: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error ?? null,
  };
}

export function useCreateReportSchedule() {
  const queryClient = useQueryClient();
  const preferredGateway = useModelStore((state) => state.gateway);
  const preferredModel = useModelStore((state) => state.model);

  return useMutation({
    mutationFn: (input: CreateReportScheduleInput) =>
      apiFetch<Schedule>("/api/v1/reports/schedules", {
        method: "POST",
        body: JSON.stringify({
          projectId: input.projectId,
          branch: input.branch,
          cadence: input.cadence ?? "daily",
          dayOfWeek: input.dayOfWeek ?? 1,
          hourLocal: input.hour ?? 9,
          timezone: input.timezone ?? "UTC",
          gateway: preferredGateway ?? undefined,
          model: preferredModel ?? undefined,
        }),
      }),
    onSuccess: (_schedule, input) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.reportSchedules.all,
      });
      toast.success("Schedule created", {
        description: cadenceSummary({
          cadence: input.cadence ?? "daily",
          dayOfWeek: input.dayOfWeek ?? 1,
          hour: input.hour ?? 9,
          timezone: input.timezone ?? "UTC",
        }),
      });
    },
    onError: (error) => {
      toast.error(errorMessage(error, "Failed to create schedule"));
    },
  });
}

export function useUpdateReportSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      id: string;
      schedule: UpdateReportScheduleInput;
    }) =>
      apiFetch<Schedule>(`/api/v1/reports/schedules/${input.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          cadence: input.schedule.cadence,
          dayOfWeek: input.schedule.dayOfWeek,
          hourLocal: input.schedule.hour,
          timezone: input.schedule.timezone,
          gateway: input.schedule.gateway,
          model: input.schedule.model,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.reportSchedules.all,
      });
      toast.success("Schedule updated");
    },
    onError: (error) => {
      toast.error(errorMessage(error, "Failed to update schedule"));
    },
  });
}

export function useDeleteReportSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<void>(`/api/v1/reports/schedules/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.reportSchedules.all,
      });
      toast.success("Schedule deleted");
    },
    onError: (error) => {
      toast.error(errorMessage(error, "Failed to delete schedule"));
    },
  });
}

export function useRunReportSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ scheduleId: string; status: "running" }>(
        `/api/v1/reports/schedules/${id}/run`,
        { method: "POST", body: "{}" },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.reportSchedules.all,
      });
      toast.success("Report run started");
    },
    onError: (error) => {
      toast.error(errorMessage(error, "Failed to run schedule"));
    },
  });
}

export function useSetAllScheduleModels() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      schedules: Array<{ id: string }>;
      gateway: string | null;
      model: string | null;
    }) => {
      await Promise.all(
        input.schedules.map((schedule) =>
          apiFetch<Schedule>(`/api/v1/reports/schedules/${schedule.id}`, {
            method: "PATCH",
            body: JSON.stringify({
              gateway: input.gateway,
              model: input.model,
            }),
          }),
        ),
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.reportSchedules.all,
      });
      toast.success("Model updated");
    },
    onError: (error) => {
      toast.error(errorMessage(error, "Failed to update model"));
    },
  });
}
