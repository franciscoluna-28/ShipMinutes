import { CronExpressionParser } from "cron-parser";
import type { ReportCadence } from "@/reports/period";

export type NextRunInput = {
  cadence: ReportCadence;
  dayOfWeek: number;
  hourLocal: number;
  timezone: string;
};

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format();
    return true;
  } catch {
    return false;
  }
}

export function computeNextRun(
  schedule: NextRunInput,
  now: Date = new Date(),
): Date {
  const expression =
    schedule.cadence === "weekly"
      ? `0 ${schedule.hourLocal} * * ${schedule.dayOfWeek}`
      : `0 ${schedule.hourLocal} * * *`;

  return CronExpressionParser.parse(expression, {
    currentDate: now,
    tz: schedule.timezone,
  })
    .next()
    .toDate();
}
