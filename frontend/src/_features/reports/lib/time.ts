export const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export type Cadence = "daily" | "weekly";

export function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

export function formatUtc(date: string | Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).format(new Date(date));
}

export function formatInTimeZone(
  date: string | Date,
  timeZone?: string,
  locale?: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    ...(timeZone ? { timeZone } : {}),
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).format(new Date(date));
}

export function formatUtcWithLocal(date: string | Date): {
  utc: string;
  local: string;
} {
  return {
    utc: formatUtc(date),
    local: formatInTimeZone(date),
  };
}

export function friendlyTimeZoneLabel(timeZone?: string): string {
  if (!timeZone) return "UTC";
  const segment = timeZone.split("/").pop() ?? timeZone;
  return segment.replace(/_/g, " ");
}

export function formatNextRun(
  date: string | Date,
  timeZone?: string,
  locale?: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    ...(timeZone ? { timeZone } : {}),
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

export function formatNextRunRelative(
  date: string | Date,
  now: Date = new Date(),
  locale?: string,
): string {
  const diffMs = new Date(date).getTime() - now.getTime();
  if (Math.abs(diffMs) <= 60_000) return "Due now";
  if (diffMs < 0) return "Overdue";
  return formatRelativeTime(date, now, locale);
}

export function formatRelativeTime(
  date: string | Date,
  now: Date = new Date(),
  locale?: string,
): string {
  const diffMs = new Date(date).getTime() - now.getTime();
  const abs = Math.abs(diffMs);
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

  if (abs < 60_000) {
    return "Just now";
  }
  if (abs < 3_600_000) {
    return formatter.format(Math.round(diffMs / 60_000), "minute");
  }
  if (abs < 86_400_000) {
    return formatter.format(Math.round(diffMs / 3_600_000), "hour");
  }
  return formatter.format(Math.round(diffMs / 86_400_000), "day");
}

export function formatPeriod(start: string | Date, end: string | Date): string {
  const formatter = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  });
  return `${formatter.format(new Date(start))} – ${formatter.format(new Date(end))}`;
}

export function formatPeriodDate(
  start: string | Date,
  end: string | Date,
  locale?: string,
): string {
  const formatter = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const first = formatter.format(new Date(start));
  const last = formatter.format(new Date(end));
  return first === last ? first : `${first} – ${last}`;
}

export function formatHourLocal(hour: number): string {
  const date = new Date(2000, 0, 1, hour, 0, 0);
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function cadenceSummary(input: {
  cadence: string;
  dayOfWeek: number;
  hour: number;
  timezone: string;
}): string {
  const time = formatHourLocal(input.hour);
  if (input.cadence === "weekly") {
    return `Runs every ${WEEKDAYS[input.dayOfWeek] ?? "Monday"} at ${time} (${input.timezone})`;
  }
  return `Runs every day at ${time} (${input.timezone})`;
}

export function localCadenceLabel(input: {
  cadence: string;
  nextRunAt: string | Date;
  timezone: string;
}): string {
  const date = new Date(input.nextRunAt);
  const day = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: input.timezone,
  }).format(date);
  const hour = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: input.timezone,
  }).format(date);

  if (input.cadence === "weekly") {
    return `Weekly on ${day} at ${hour}`;
  }
  return `Daily at ${hour}`;
}

export function summaryPreview(summary: string, maxLength = 240): string {
  const plain = summary.replace(/\s+/g, " ").trim();
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength).trimEnd()}...`;
}

function tokenCount(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value < 0) return "-";
  if (value < 1_000) return `${Math.round(value)}`;
  if (value < 1_000_000) {
    const thousands = value / 1_000;
    return `${thousands.toFixed(thousands < 10 ? 1 : 0)}k`;
  }
  return `${(value / 1_000_000).toFixed(1)}M`;
}

export function formatTokenUsage(
  input: number | null,
  output: number | null,
): string {
  if (input === null && output === null) return "-";
  return `${tokenCount(input)} in - ${tokenCount(output)} out`;
}

export function formatCost(value: string | null): string {
  if (value === null) return "-";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "-";
  if (amount === 0) return "Free";
  if (amount < 0.01) return `$${amount.toFixed(6)}`;
  return `$${amount.toFixed(2)}`;
}
