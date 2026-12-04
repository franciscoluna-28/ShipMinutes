import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export type ReportSectionKey = "shipped" | "fixed" | "infra" | "watch";

export type ReportItem = {
  text: string;
  commitShas: string[];
};

export type ReportSection = {
  key: ReportSectionKey;
  title: string;
  items: ReportItem[];
};

export type ReportContent = {
  summary: string;
  sections: ReportSection[];
};

export type SourceCommitSnapshot = {
  sha: string;
  author: string | null;
  committedAt: string;
  message: string;
  url: string | null;
  filesChanged: string[];
  additions: number;
  deletions: number;
};

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    owner: text("owner").notNull(),
    repo: text("repo").notNull(),
    defaultBranch: text("default_branch").default("main").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    ownerRepoIdx: uniqueIndex("projects_owner_repo_idx").on(table.owner, table.repo),
  }),
);

export const reportSchedules = pgTable(
  "report_schedules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .references(() => projects.id, { onDelete: "cascade" })
      .notNull(),
    branch: text("branch").notNull(),
    cadence: text("cadence").default("daily").notNull(),
    dayOfWeek: smallint("day_of_week").default(1).notNull(),
    hourLocal: smallint("hour_local").default(9).notNull(),
    timezone: text("timezone").default("UTC").notNull(),
    enabled: boolean("enabled").default(true).notNull(),
    gateway: text("gateway"),
    model: text("model"),
    nextRunAt: timestamp("next_run_at", { withTimezone: true }).notNull(),
    running: boolean("running").default(false).notNull(),
    lastSuccessAt: timestamp("last_success_at", { withTimezone: true }),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    projectBranchIdx: uniqueIndex("report_schedules_project_branch_idx").on(
      table.projectId,
      table.branch,
    ),
    dueIdx: index("report_schedules_due_idx").on(table.enabled, table.nextRunAt),
  }),
);

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .references(() => projects.id, { onDelete: "cascade" })
      .notNull(),
    scheduleId: uuid("schedule_id").references(() => reportSchedules.id, {
      onDelete: "set null",
    }),
    branch: text("branch").notNull(),
    periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
    periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
    content: jsonb("content").$type<ReportContent>().notNull(),
    sourceCommits: jsonb("source_commits")
      .$type<SourceCommitSnapshot[]>()
      .default(sql`'[]'::jsonb`)
      .notNull(),
    gateway: text("gateway").notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    estimatedCostUsd: numeric("estimated_cost_usd", { precision: 12, scale: 6 }),
    promptVersion: text("prompt_version").notNull(),
    evidenceChars: integer("evidence_chars").default(0).notNull(),
    commitsScanned: integer("commits_scanned").default(0).notNull(),
    filesTouched: integer("files_touched").default(0).notNull(),
    commitsIncluded: integer("commits_included").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    projectCreatedIdx: index("reports_project_created_idx").on(
      table.projectId,
      table.createdAt,
    ),
    createdIdx: index("reports_created_idx").on(table.createdAt),
  }),
);

export const usageEvents = pgTable(
  "usage_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id").references(() => projects.id, {
      onDelete: "set null",
    }),
    scheduleId: uuid("schedule_id").references(() => reportSchedules.id, {
      onDelete: "set null",
    }),
    reportId: uuid("report_id"),
    stage: text("stage").default("report").notNull(),
    gateway: text("gateway").notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    estimatedCostUsd: numeric("estimated_cost_usd", { precision: 12, scale: 6 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    projectCreatedIdx: index("usage_events_project_created_idx").on(
      table.projectId,
      table.createdAt,
    ),
    createdIdx: index("usage_events_created_idx").on(table.createdAt),
  }),
);

export type ProjectRow = typeof projects.$inferSelect;
export type ReportScheduleRow = typeof reportSchedules.$inferSelect;
export type ReportRow = typeof reports.$inferSelect;
export type UsageEventRow = typeof usageEvents.$inferSelect;
