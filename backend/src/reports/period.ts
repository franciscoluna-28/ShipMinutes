export type ReportCadence = "daily" | "weekly";

const DAY_MS = 86_400_000;

export type QueryWindow = {
  since: Date;
  until: Date;
  shallowStart: Date;
  firstRun: boolean;
};

/**
 * The watermark window: everything since the last successful run.
 * This is the only range the git query sees, so late commits and failed
 * runs are caught up on the next run.
 */
export function resolveQueryWindow(input: {
  cadence: ReportCadence;
  lastSuccessAt: Date | null;
  now: Date;
  shallowDays: number;
}): QueryWindow {
  const until = input.now;
  const shallowStart = new Date(until.getTime() - input.shallowDays * DAY_MS);

  if (input.lastSuccessAt) {
    const since =
      input.lastSuccessAt.getTime() < shallowStart.getTime()
        ? shallowStart
        : input.lastSuccessAt;
    return { since, until, shallowStart, firstRun: false };
  }

  const windowMs = input.cadence === "daily" ? DAY_MS : 7 * DAY_MS;
  return {
    since: new Date(until.getTime() - windowMs),
    until,
    shallowStart,
    firstRun: true,
  };
}

export type CalendarPeriod = {
  start: Date;
  end: Date;
};

function localDate(
  at: Date,
  timeZone: string,
): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(at);
  const value = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);
  return { year: value("year"), month: value("month"), day: value("day") };
}

/**
 * The buyer-facing calendar label. It is the last completed local day or
 * week before the run, independent of how far back the watermark reached.
 * Dates are stored as UTC midnight placeholders so the label never shifts
 * when rendered in another timezone.
 */
export function resolveCalendarPeriod(input: {
  cadence: ReportCadence;
  at: Date;
  timezone: string;
}): CalendarPeriod {
  const { year, month, day } = localDate(input.at, input.timezone);
  const end = new Date(Date.UTC(year, month - 1, day));
  end.setUTCDate(end.getUTCDate() - 1);

  const span = input.cadence === "weekly" ? 7 : 1;
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - (span - 1));

  return { start, end };
}
