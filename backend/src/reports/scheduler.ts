import { env } from "@/shared/config/env";
import { logger } from "@/shared/logger";
import { scheduleService } from "@/reports/schedule-service";

let timer: NodeJS.Timeout | null = null;
let ticking = false;

async function tick(): Promise<void> {
  if (ticking) return;
  ticking = true;
  try {
    await scheduleService.runDueSchedules();
  } catch (error) {
    logger.error(
      { err: error instanceof Error ? error.message : String(error) },
      "report scheduler tick failed",
    );
  } finally {
    ticking = false;
  }
}

export function startReportScheduler(): void {
  if (timer) return;

  timer = setInterval(() => void tick(), env.REPORT_POLL_INTERVAL_MS);

  void (async () => {
    try {
      await scheduleService.recoverInterrupted();
    } catch (error) {
      logger.error(
        { err: error instanceof Error ? error.message : String(error) },
        "report scheduler recovery failed",
      );
    }
    await tick();
  })();

  logger.info(
    { intervalMs: env.REPORT_POLL_INTERVAL_MS },
    "report scheduler started",
  );
}

export function stopReportScheduler(): void {
  if (!timer) return;
  clearInterval(timer);
  timer = null;
}
