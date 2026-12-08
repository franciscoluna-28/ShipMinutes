import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import type { ReportContent, SourceCommitSnapshot } from "../src/db/schema";

type ProjectFixture = {
  id: string;
  owner: string;
  repo: string;
  defaultBranch: string;
  createdAt: string;
  updatedAt: string;
};

type ScheduleFixture = {
  id: string;
  projectId: string;
  branch: string;
  cadence: string;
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

type ReportFixture = {
  id: string;
  projectId: string;
  scheduleId: string | null;
  branch: string;
  periodStart: string;
  periodEnd: string;
  content: ReportContent;
  sourceCommits: SourceCommitSnapshot[];
  gateway: string;
  model: string;
  inputTokens: number | null;
  outputTokens: number | null;
  estimatedCostUsd: string | null;
  promptVersion: string;
  evidenceChars: number;
  commitsScanned: number;
  filesTouched: number;
  commitsIncluded: number;
  createdAt: string;
};

type ProjectsFixture = {
  projects: ProjectFixture[];
  schedules: ScheduleFixture[];
};

type ReportsFixture = {
  reports: ReportFixture[];
};

const fixturesDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../fixtures",
);
const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgres://shipminutes:shipminutes@localhost:5432/shipminutes";

function date(value: string): Date {
  return new Date(value);
}

function nullableDate(value: string | null): Date | null {
  return value ? new Date(value) : null;
}

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await fs.readFile(path.join(fixturesDir, file), "utf8")) as T;
}

async function main() {
  if (process.env.SAMPLE_MODE !== "true") {
    throw new Error("Refusing to seed fixtures without SAMPLE_MODE=true");
  }

  const { projects, schedules } = await readJson<ProjectsFixture>(
    "sample-projects.json",
  );
  const { reports } = await readJson<ReportsFixture>("sample-report.json");

  if (!Array.isArray(projects) || !Array.isArray(schedules)) {
    throw new Error("sample-projects.json must contain projects and schedules");
  }
  if (!Array.isArray(reports)) {
    throw new Error("sample-report.json must contain reports");
  }

  const sql = postgres(DATABASE_URL, { max: 1 });
  const db = drizzle(sql, { schema });

  try {
    await db.transaction(async (tx) => {
      const reportIds = reports.map((report) => report.id);

      if (reportIds.length > 0) {
        await tx
          .delete(schema.reports)
          .where(inArray(schema.reports.id, reportIds));
      }

      if (projects.length > 0) {
        await tx
          .insert(schema.projects)
          .values(
            projects.map((project) => ({
              id: project.id,
              owner: project.owner,
              repo: project.repo,
              defaultBranch: project.defaultBranch,
              createdAt: date(project.createdAt),
              updatedAt: date(project.updatedAt),
            })),
          )
          .onConflictDoNothing();
      }

      if (schedules.length > 0) {
        await tx
          .insert(schema.reportSchedules)
          .values(
            schedules.map((schedule) => ({
              id: schedule.id,
              projectId: schedule.projectId,
              branch: schedule.branch,
              cadence: schedule.cadence,
              dayOfWeek: schedule.dayOfWeek,
              hourLocal: schedule.hourLocal,
              timezone: schedule.timezone,
              enabled: schedule.enabled,
              gateway: schedule.gateway,
              model: schedule.model,
              nextRunAt: date(schedule.nextRunAt),
              running: schedule.running,
              lastSuccessAt: nullableDate(schedule.lastSuccessAt),
              lastError: schedule.lastError,
              createdAt: date(schedule.createdAt),
              updatedAt: date(schedule.updatedAt),
            })),
          )
          .onConflictDoNothing();
      }

      if (reports.length > 0) {
        await tx.insert(schema.reports).values(
          reports.map((report) => ({
            id: report.id,
            projectId: report.projectId,
            scheduleId: report.scheduleId,
            branch: report.branch,
            periodStart: date(report.periodStart),
            periodEnd: date(report.periodEnd),
            content: report.content,
            sourceCommits: report.sourceCommits,
            gateway: report.gateway,
            model: report.model,
            inputTokens: report.inputTokens,
            outputTokens: report.outputTokens,
            estimatedCostUsd: report.estimatedCostUsd,
            promptVersion: report.promptVersion,
            evidenceChars: report.evidenceChars,
            commitsScanned: report.commitsScanned,
            filesTouched: report.filesTouched,
            commitsIncluded: report.commitsIncluded,
            createdAt: date(report.createdAt),
          })),
        );
      }
    });

    console.log(
      `Seeded ${projects.length} projects, ${schedules.length} schedules, ${reports.length} reports`,
    );
  } finally {
    await sql.end();
  }
}

main().catch((error) => {
  console.error("Sample seed failed:", error);
  process.exit(1);
});
