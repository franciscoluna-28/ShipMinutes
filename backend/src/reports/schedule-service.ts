import { env } from "@/shared/config/env";
import { httpErrors } from "@/shared/errors";
import { logger } from "@/shared/logger";
import { projectsStore } from "@/api/projects/store";
import { isAIGateway } from "@/ai/providers";
import {
  ReportBudgetExceededError,
  reportsService,
} from "@/reports/service";
import { computeNextRun, isValidTimeZone } from "@/reports/next-run";
import {
  createScheduleStore,
  scheduleStore,
  type ScheduleView,
} from "@/reports/schedule-store";
import type { ReportCadence } from "@/reports/period";
import type { ReportScheduleRow } from "@/db/schema";

export const REPORT_CADENCES = ["daily", "weekly"] as const;

export function isReportCadence(value: string): value is ReportCadence {
  return value === "daily" || value === "weekly";
}

export type ScheduleDTO = {
  id: string;
  projectId: string;
  owner: string;
  repo: string;
  branch: string;
  cadence: ReportCadence;
  dayOfWeek: number;
  hourLocal: number;
  timezone: string;
  enabled: boolean;
  gateway: string | null;
  model: string | null;
  nextRunAt: string;
  running: boolean;
  lastSuccessAt: string | null;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateScheduleInput = {
  projectId: string;
  branch: string;
  cadence?: ReportCadence;
  dayOfWeek?: number;
  hourLocal?: number;
  timezone?: string;
  enabled?: boolean;
  gateway?: string | null;
  model?: string | null;
};

export type UpdateScheduleInput = {
  cadence?: ReportCadence;
  dayOfWeek?: number;
  hourLocal?: number;
  timezone?: string;
  enabled?: boolean;
  gateway?: string | null;
  model?: string | null;
};

type ScheduleServiceDeps = {
  schedules: ReturnType<typeof createScheduleStore>;
  projects: Pick<typeof projectsStore, "getById">;
  reports: Pick<typeof reportsService, "generateReport">;
  now: () => Date;
  retryDelayMs: number;
};

const defaultDeps: ScheduleServiceDeps = {
  schedules: scheduleStore,
  projects: projectsStore,
  reports: reportsService,
  now: () => new Date(),
  retryDelayMs: env.REPORT_RETRY_DELAY_MS,
};

function cadenceOf(value: string): ReportCadence {
  return isReportCadence(value) ? value : "weekly";
}

function configOf(row: ReportScheduleRow) {
  return {
    cadence: cadenceOf(row.cadence),
    dayOfWeek: row.dayOfWeek,
    hourLocal: row.hourLocal,
    timezone: row.timezone,
  };
}

function requireBranch(branch: string | undefined): string {
  const value = branch?.trim() ?? "";
  if (!value) throw httpErrors.badRequest("branch is required");
  return value;
}

function requireCadence(value: string | undefined): ReportCadence {
  if (value === undefined) return "daily";
  if (!isReportCadence(value)) {
    throw httpErrors.badRequest("cadence must be daily or weekly");
  }
  return value;
}

function requireDayOfWeek(value: number | undefined): number {
  const day = value ?? 1;
  if (!Number.isInteger(day) || day < 0 || day > 6) {
    throw httpErrors.badRequest("dayOfWeek must be between 0 and 6");
  }
  return day;
}

function requireHour(value: number | undefined): number {
  const hour = value ?? 9;
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw httpErrors.badRequest("hourLocal must be between 0 and 23");
  }
  return hour;
}

function requireTimeZone(value: string | undefined): string {
  const timeZone = value?.trim() || "UTC";
  if (!isValidTimeZone(timeZone)) {
    throw httpErrors.badRequest("Invalid timezone");
  }
  return timeZone;
}

function requireGateway(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const gateway = value.trim();
  if (!gateway) return null;
  if (!isAIGateway(gateway)) {
    throw httpErrors.badRequest("Unsupported AI gateway");
  }
  return gateway;
}

function requireModel(value: string | null | undefined): string | null {
  const model = value?.trim() ?? "";
  return model || null;
}

function toDTO(row: ScheduleView): ScheduleDTO {
  return {
    id: row.id,
    projectId: row.projectId,
    owner: row.owner,
    repo: row.repo,
    branch: row.branch,
    cadence: cadenceOf(row.cadence),
    dayOfWeek: row.dayOfWeek,
    hourLocal: row.hourLocal,
    timezone: row.timezone,
    enabled: row.enabled,
    gateway: row.gateway,
    model: row.model,
    nextRunAt: row.nextRunAt.toISOString(),
    running: row.running,
    lastSuccessAt: row.lastSuccessAt?.toISOString() ?? null,
    lastError: row.lastError,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function createScheduleService(
  overrides: Partial<ScheduleServiceDeps> = {},
) {
  const deps: ScheduleServiceDeps = { ...defaultDeps, ...overrides };

  async function execute(
    schedule: ReportScheduleRow,
    now: Date,
  ): Promise<void> {
    try {
      const report = await deps.reports.generateReport({
        projectId: schedule.projectId,
        branch: schedule.branch,
        cadence: cadenceOf(schedule.cadence),
        lastSuccessAt: schedule.lastSuccessAt,
        timezone: schedule.timezone,
        gateway: schedule.gateway,
        model: schedule.model,
        scheduleId: schedule.id,
        now,
      });

      await deps.schedules.markScheduleSucceeded({
        id: schedule.id,
        lastSuccessAt: now,
        now: deps.now(),
      });

      logger.info(
        { scheduleId: schedule.id, reportId: report.id },
        "report schedule succeeded",
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const failureNow = deps.now();
      const nextRunAt =
        error instanceof ReportBudgetExceededError
          ? computeNextRun(configOf(schedule), failureNow)
          : new Date(failureNow.getTime() + deps.retryDelayMs);

      await deps.schedules.markScheduleFailed({
        id: schedule.id,
        error: message,
        nextRunAt,
        now: failureNow,
      });

      logger.error(
        {
          scheduleId: schedule.id,
          err: message,
          nextRunAt: nextRunAt.toISOString(),
        },
        "report schedule failed",
      );
    }
  }

  async function listSchedules(): Promise<ScheduleDTO[]> {
    const rows = await deps.schedules.listSchedules();
    return rows.map(toDTO);
  }

  async function createSchedule(
    input: CreateScheduleInput,
  ): Promise<ScheduleDTO> {
    const project = await deps.projects.getById(input.projectId);
    if (!project) throw httpErrors.notFound("Project not found");

    const branch = requireBranch(input.branch);
    const existing = await deps.schedules.getScheduleByProjectBranch(
      project.id,
      branch,
    );
    if (existing) {
      throw httpErrors.conflict(
        "A schedule already exists for this project and branch",
      );
    }

    const cadence = requireCadence(input.cadence);
    const dayOfWeek = requireDayOfWeek(input.dayOfWeek);
    const hourLocal = requireHour(input.hourLocal);
    const timezone = requireTimeZone(input.timezone);
    const now = deps.now();

    let row: ReportScheduleRow;
    try {
      row = await deps.schedules.createSchedule({
        projectId: project.id,
        branch,
        cadence,
        dayOfWeek,
        hourLocal,
        timezone,
        enabled: input.enabled ?? true,
        gateway: requireGateway(input.gateway),
        model: requireModel(input.model),
        nextRunAt: computeNextRun(
          { cadence, dayOfWeek, hourLocal, timezone },
          now,
        ),
      });
    } catch (error) {
      if ((error as { code?: string }).code === "23505") {
        throw httpErrors.conflict(
          "A schedule already exists for this project and branch",
        );
      }
      throw error;
    }

    return toDTO({ ...row, owner: project.owner, repo: project.repo });
  }

  async function updateSchedule(
    id: string,
    input: UpdateScheduleInput,
  ): Promise<ScheduleDTO> {
    const current = await deps.schedules.getSchedule(id);
    if (!current) throw httpErrors.notFound("Schedule not found");

    const cadence =
      input.cadence !== undefined
        ? requireCadence(input.cadence)
        : cadenceOf(current.cadence);
    const dayOfWeek =
      input.dayOfWeek !== undefined
        ? requireDayOfWeek(input.dayOfWeek)
        : current.dayOfWeek;
    const hourLocal =
      input.hourLocal !== undefined
        ? requireHour(input.hourLocal)
        : current.hourLocal;
    const timezone =
      input.timezone !== undefined
        ? requireTimeZone(input.timezone)
        : current.timezone;
    const enabled = input.enabled ?? current.enabled;
    const gateway =
      input.gateway !== undefined
        ? requireGateway(input.gateway)
        : current.gateway;
    const model =
      input.model !== undefined ? requireModel(input.model) : current.model;
    const now = deps.now();

    const updated = await deps.schedules.updateSchedule(id, {
      cadence,
      dayOfWeek,
      hourLocal,
      timezone,
      enabled,
      gateway,
      model,
      nextRunAt: computeNextRun(
        { cadence, dayOfWeek, hourLocal, timezone },
        now,
      ),
    });
    if (!updated) throw httpErrors.notFound("Schedule not found");

    const view = await deps.schedules.getScheduleView(id);
    if (!view) throw httpErrors.notFound("Schedule not found");
    return toDTO(view);
  }

  async function deleteSchedule(id: string): Promise<void> {
    const deleted = await deps.schedules.deleteSchedule(id);
    if (!deleted) throw httpErrors.notFound("Schedule not found");
  }

  async function runDueSchedules(): Promise<void> {
    const now = deps.now();
    const due = await deps.schedules.listDueSchedules(now);

    for (const schedule of due) {
      const nextRunAt = computeNextRun(configOf(schedule), now);
      const claimed = await deps.schedules.claimSchedule({
        id: schedule.id,
        nextRunAt,
        now,
      });
      if (!claimed) continue;
      await execute(claimed, now);
    }
  }

  async function runNow(
    id: string,
  ): Promise<{ scheduleId: string; status: "running" }> {
    if (env.SAMPLE_MODE) {
      throw httpErrors.conflict(
        "Sample mode: report generation is disabled",
      );
    }

    const schedule = await deps.schedules.getSchedule(id);
    if (!schedule) throw httpErrors.notFound("Schedule not found");

    const now = deps.now();
    const nextRunAt = computeNextRun(configOf(schedule), now);

    const claimed = await deps.schedules.markScheduleRunning({
      id,
      now,
      nextRunAt,
    });
    if (!claimed) {
      throw httpErrors.conflict("Schedule is already running");
    }

    void execute(claimed, now).catch((error) => {
      logger.error(
        { scheduleId: id, err: (error as Error).message },
        "manual report run failed",
      );
    });

    return { scheduleId: id, status: "running" };
  }

  async function recoverInterrupted(): Promise<number> {
    const count = await deps.schedules.markInterruptedSchedulesFailed({
      now: deps.now(),
      error: "Interrupted by restart",
    });
    if (count > 0) {
      logger.info({ count }, "marked interrupted schedules");
    }
    return count;
  }

  return {
    listSchedules,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    runDueSchedules,
    runNow,
    recoverInterrupted,
  };
}

export const scheduleService = createScheduleService();
