import { describe, expect, it } from "vitest";
import {
  resolveCalendarPeriod,
  resolveQueryWindow,
} from "@/reports/period";

const NOW = new Date("2026-03-04T12:00:00.000Z");

describe("resolveQueryWindow", () => {
  it("uses the last 24 hours for a first daily run", () => {
    const period = resolveQueryWindow({
      cadence: "daily",
      lastSuccessAt: null,
      now: NOW,
      shallowDays: 100,
    });

    expect(period.firstRun).toBe(true);
    expect(period.since.toISOString()).toBe("2026-03-03T12:00:00.000Z");
    expect(period.until).toEqual(NOW);
  });

  it("uses the last 7 days for a first weekly run", () => {
    const period = resolveQueryWindow({
      cadence: "weekly",
      lastSuccessAt: null,
      now: NOW,
      shallowDays: 100,
    });

    expect(period.since.toISOString()).toBe("2026-02-25T12:00:00.000Z");
  });

  it("starts at the last success", () => {
    const last = new Date("2026-03-01T00:00:00.000Z");
    const period = resolveQueryWindow({
      cadence: "daily",
      lastSuccessAt: last,
      now: NOW,
      shallowDays: 100,
    });

    expect(period.firstRun).toBe(false);
    expect(period.since).toEqual(last);
  });

  it("caps a long gap at the shallow window", () => {
    const period = resolveQueryWindow({
      cadence: "daily",
      lastSuccessAt: new Date("2024-01-01T00:00:00.000Z"),
      now: NOW,
      shallowDays: 100,
    });

    expect(period.since).toEqual(period.shallowStart);
  });
});

describe("resolveCalendarPeriod", () => {
  it("labels a daily run with the previous local day", () => {
    const period = resolveCalendarPeriod({
      cadence: "daily",
      at: NOW,
      timezone: "UTC",
    });

    expect(period.start.toISOString()).toBe("2026-03-03T00:00:00.000Z");
    expect(period.end.toISOString()).toBe("2026-03-03T00:00:00.000Z");
  });

  it("labels a weekly run with the previous local calendar week", () => {
    const period = resolveCalendarPeriod({
      cadence: "weekly",
      at: new Date("2026-03-09T09:00:00.000Z"),
      timezone: "UTC",
    });

    expect(period.start.toISOString()).toBe("2026-03-02T00:00:00.000Z");
    expect(period.end.toISOString()).toBe("2026-03-08T00:00:00.000Z");
  });

  it("uses the schedule timezone to pick the local day", () => {
    const period = resolveCalendarPeriod({
      cadence: "daily",
      at: new Date("2026-03-04T02:00:00.000Z"),
      timezone: "America/New_York",
    });

    expect(period.start.toISOString()).toBe("2026-03-02T00:00:00.000Z");
    expect(period.end.toISOString()).toBe("2026-03-02T00:00:00.000Z");
  });
});
