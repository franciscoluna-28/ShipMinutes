import "dotenv/config";
import { buildApp } from "@/build-app";
import { env } from "@/shared/config/env";
import { closeDb } from "@/db/client";
import { logger } from "@/shared/logger";
import { gitWorkspaceService } from "@/git/workspace";
import {
  startReportScheduler,
  stopReportScheduler,
} from "@/reports/scheduler";

async function main() {
  let app;
  try {
    app = await buildApp();
  } catch (error) {
    logger.error({ err: error }, "failed to configure auth");
    process.exit(1);
  }

  try {
    await app.listen({ port: env.PORT, host: env.HOST });
    logger.info(
      { host: env.HOST, port: env.PORT },
      `backend running at http://${env.HOST}:${env.PORT}`,
    );
    await gitWorkspaceService.sweep();
    if (!env.SAMPLE_MODE) {
      startReportScheduler();
    }
  } catch (error) {
    logger.error({ err: error }, "failed to start");
    process.exit(1);
  }

  let shuttingDown = false;
  const shutdown = async (signal: NodeJS.Signals) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, "shutting down");
    try {
      stopReportScheduler();
      await app.close();
      await closeDb();
      process.exit(0);
    } catch (error) {
      logger.error({ err: error }, "shutdown failed");
      process.exit(1);
    }
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

main();
