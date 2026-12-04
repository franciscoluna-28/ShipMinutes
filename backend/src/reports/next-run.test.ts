import { describe, expect, it } from "vitest";
import { computeNextRun, isValidTimeZone } from "@/reports/next-run";

const CONFIG = {
  cadence: "daily" as const,
  dayOfWeek: 1,
  hourLocal: 9,
  timezone: "UTC",
};

describe("computeNextRun", () => {
  it("returns today when the hour has not passed", () => {
    const next = computeNextRun(
      CONFIG,
      new Date("2026-03-04T08:00:00.000Z"),
    );
    expect(next.toISOString()).toBe("2026-03-04T09:00:00.000Z");
  });

  it("returns tomorrow when the hour has passed", () => {
    const next = computeNextRun(
      CONFIG,
      new Date("2026-03-04T10:00:00.000Z"),
    );
    expect(next.toISOString()).toBe("2026-03-05T09:00:00.000Z");
  });

  it("returns the next weekly day", () => {
    const next = computeNextRun(
      { ...CONFIG, cadence: "weekly", dayOfWeek: 1 },
      new Date("2026-03-04T12:00:00.000Z"),
    );
    expect(next.toISOString()).toBe("2026-03-09T09:00:00.000Z");
  });

  it("honors the schedule timezone", () => {
    const next = computeNextRun(
      { ...CONFIG, timezone: "America/New_York" },
      new Date("2026-03-04T12:00:00.000Z"),
    );
    expect(next.toISOString()).toBe("2026-03-04T14:00:00.000Z");
  });
});

describe("isValidTimeZone", () => {
  it("accepts UTC and rejects nonsense", () => {
    expect(isValidTimeZone("UTC")).toBe(true);
    expect(isValidTimeZone("America/New_York")).toBe(true);
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
    expect(isValidTimeZone("")).toBe(false);
  });
});
