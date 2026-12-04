import { describe, expect, it } from "vitest";
import { startOfUtcDay } from "@/usage/time";

describe("startOfUtcDay", () => {
  it("returns UTC midnight", () => {
    expect(
      startOfUtcDay(new Date("2026-03-04T23:59:59.999Z")).toISOString(),
    ).toBe("2026-03-04T00:00:00.000Z");
  });
});
