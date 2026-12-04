import { describe, expect, it, vi } from "vitest";
import type { ProjectRow, ReportScheduleRow } from "@/db/schema";
import { createScheduleService } from "@/reports/schedule-service";
import type { createScheduleStore } from "@/reports/schedule-store";
import { ReportBudgetExceededError } from "@/reports/service";

type ServiceDeps = Required<
  NonNullable<Parameters<typeof createScheduleService>[0]>
>;

const NOW = new Date("2026-03-04T12:00:00.000Z");

const PROJECT: ProjectRow = {
  id: "p1",
  owner: "owner",
  repo: "repo",
  defaultBranch: "main",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

function makeSchedule(
  overrides: Partial<ReportScheduleRow> = {},
): ReportScheduleRow {
  return {
    id: "s1",
    projectId: "p1",
    branch: "main",
    cadence: "daily",
    dayOfWeek: 1,
    hourLocal: 9,
    timezone: "UTC",
    enabled: true,
    gateway: null,
    model: null,
    nextRunAt: new Date("2026-03-04T09:00:00.000Z"),
    running: false,
    lastSuccessAt: null,
    lastError: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

function makeStore(initial: ReportScheduleRow | null = makeSchedule()) {
  let current = initial;

  return {
    listSchedules: vi.fn(async () =>
      current ? [{ ...current, owner: "owner", repo: "repo" }] : [],
    ),
    getSchedule: vi.fn(async (id: string) =>
      current && current.id === id ? current : null,
    ),
    getScheduleView: vi.fn(async (id: string) =>
      current && current.id === id
        ? { ...current, owner: "owner", repo: "repo" }
        : null,
    ),
    getScheduleByProjectBranch: vi.fn(async () => null),
    createSchedule: vi.fn(async (input: Record<string, unknown>) => {
      current = { ...makeSchedule(), ...input };
      return current;
    }),
    updateSchedule: vi.fn(async (id: string, patch: Record<string, unknown>) => {
      if (!current || current.id !== id) return null;
      current = { ...current, ...patch };
      return current;
    }),
    deleteSchedule: vi.fn(async (id: string) => {
      if (!current || current.id !== id) return false;
      current = null;
      return true;
    }),
    listDueSchedules: vi.fn(async () => (current ? [current] : [])),
    claimSchedule: vi.fn(
      async (input: { id: string; nextRunAt: Date; now: Date }) => {
        if (!current || current.id !== input.id) return null;
        current = { ...current, running: true, nextRunAt: input.nextRunAt };
        return current;
      },
    ),
    markScheduleRunning: vi.fn(
      async (input: { id: string; now: Date; nextRunAt?: Date }) => {
        if (!current || current.id !== input.id) return null;
        current = {
          ...current,
          running: true,
          ...(input.nextRunAt ? { nextRunAt: input.nextRunAt } : {}),
        };
        return current;
      },
    ),
    markScheduleSucceeded: vi.fn(async () => {}),
    markScheduleFailed: vi.fn(async () => {}),
    markInterruptedSchedulesFailed: vi.fn(async () => 1),
  } as unknown as ReturnType<typeof createScheduleStore>;
}

function makeHarness(
  overrides: Partial<ServiceDeps> = {},
  schedule: ReportScheduleRow | null = makeSchedule(),
) {
  const schedules = makeStore(schedule);
  const reports = {
    generateReport: vi.fn(async () => ({
      id: "r1",
    })),
  } as unknown as ServiceDeps["reports"];
  const projects = {
    getById: vi.fn(async () => PROJECT),
  } as unknown as ServiceDeps["projects"];

  const deps: ServiceDeps = {
    schedules,
    projects,
    reports,
    now: () => NOW,
    retryDelayMs: 300_000,
    ...overrides,
  };

  return {
    service: createScheduleService(deps),
    schedules,
    reports,
    projects,
  };
}

const CREATE_INPUT = {
  projectId: "p1",
  branch: " main ",
};

describe("schedule service", () => {
  it("creates a schedule with the next daily run", async () => {
    const harness = makeHarness();
    const schedule = await harness.service.createSchedule(CREATE_INPUT);

    expect(harness.schedules.createSchedule).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: "p1",
        branch: "main",
        cadence: "daily",
        dayOfWeek: 1,
        hourLocal: 9,
        timezone: "UTC",
        enabled: true,
        nextRunAt: new Date("2026-03-05T09:00:00.000Z"),
      }),
    );
    expect(schedule.branch).toBe("main");
    expect(schedule.owner).toBe("owner");
  });

  it("rejects a duplicate project branch schedule", async () => {
    const harness = makeHarness();
    harness.schedules.getScheduleByProjectBranch = vi.fn(async () =>
      makeSchedule(),
    ) as unknown as typeof harness.schedules.getScheduleByProjectBranch;

    await expect(
      harness.service.createSchedule(CREATE_INPUT),
    ).rejects.toThrow("already exists");
  });

  it("rejects an invalid timezone", async () => {
    const harness = makeHarness();

    await expect(
      harness.service.createSchedule({
        ...CREATE_INPUT,
        timezone: "Mars/Olympus",
      }),
    ).rejects.toThrow("Invalid timezone");
    expect(harness.schedules.createSchedule).not.toHaveBeenCalled();
  });

  it("updates a schedule and recomputes the next run", async () => {
    const harness = makeHarness();
    const updated = await harness.service.updateSchedule("s1", {
      cadence: "weekly",
      dayOfWeek: 5,
      hourLocal: 10,
    });

    expect(harness.schedules.updateSchedule).toHaveBeenCalledWith(
      "s1",
      expect.objectContaining({
        cadence: "weekly",
        dayOfWeek: 5,
        hourLocal: 10,
        nextRunAt: new Date("2026-03-06T10:00:00.000Z"),
      }),
    );
    expect(updated.cadence).toBe("weekly");
  });

  it("returns 404 for a missing schedule", async () => {
    const harness = makeHarness({}, null);

    await expect(
      harness.service.updateSchedule("s1", { enabled: false }),
    ).rejects.toThrow("Schedule not found");
    await expect(harness.service.deleteSchedule("s1")).rejects.toThrow(
      "Schedule not found",
    );
  });

  it("runs a due schedule and records success", async () => {
    const harness = makeHarness();
    await harness.service.runDueSchedules();

    expect(harness.reports.generateReport).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: "p1",
        branch: "main",
        cadence: "daily",
        timezone: "UTC",
        scheduleId: "s1",
      }),
    );
    expect(harness.schedules.markScheduleSucceeded).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "s1",
        lastSuccessAt: NOW,
      }),
    );
  });

  it("retries soon after a normal failure", async () => {
    const harness = makeHarness();
    harness.reports.generateReport = vi.fn(async () => {
      throw new Error("boom");
    }) as unknown as typeof harness.reports.generateReport;

    await harness.service.runDueSchedules();

    expect(harness.schedules.markScheduleFailed).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "s1",
        error: "boom",
        nextRunAt: new Date("2026-03-04T12:05:00.000Z"),
      }),
    );
  });

  it("waits for the next cadence after a budget failure", async () => {
    const harness = makeHarness();
    harness.reports.generateReport = vi.fn(async () => {
      throw new ReportBudgetExceededError("p1");
    }) as unknown as typeof harness.reports.generateReport;

    await harness.service.runDueSchedules();

    expect(harness.schedules.markScheduleFailed).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "s1",
        nextRunAt: new Date("2026-03-05T09:00:00.000Z"),
      }),
    );
  });

  it("rejects run-now when the schedule is already running", async () => {
    const harness = makeHarness();
    harness.schedules.markScheduleRunning = vi.fn(
      async () => null,
    ) as unknown as typeof harness.schedules.markScheduleRunning;

    await expect(harness.service.runNow("s1")).rejects.toThrow(
      "already running",
    );
    expect(harness.reports.generateReport).not.toHaveBeenCalled();
  });

  it("recovers interrupted schedules", async () => {
    const harness = makeHarness();
    await expect(harness.service.recoverInterrupted()).resolves.toBe(1);
    expect(
      harness.schedules.markInterruptedSchedulesFailed,
    ).toHaveBeenCalledOnce();
  });
});
