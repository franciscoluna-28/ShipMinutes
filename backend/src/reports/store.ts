import { desc, eq } from "drizzle-orm";
import { db, type DbOrTx } from "@/db/client";
import {
  projects,
  reports,
  type ReportContent,
  type ReportRow,
  type SourceCommitSnapshot,
} from "@/db/schema";

export type ReportView = ReportRow & {
  owner: string;
  repo: string;
};

export type CreateReportInput = {
  projectId: string;
  scheduleId: string | null;
  branch: string;
  periodStart: Date;
  periodEnd: Date;
  content: ReportContent;
  sourceCommits: SourceCommitSnapshot[];
  gateway: string;
  model: string;
  inputTokens: number | null;
  outputTokens: number | null;
  estimatedCostUsd: number | null;
  promptVersion: string;
  evidenceChars: number;
  commitsScanned: number;
  filesTouched: number;
  commitsIncluded: number;
};

function selectReports(client: DbOrTx) {
  return client
    .select({ report: reports, owner: projects.owner, repo: projects.repo })
    .from(reports)
    .innerJoin(projects, eq(reports.projectId, projects.id));
}

function toView(row: {
  report: ReportRow;
  owner: string;
  repo: string;
}): ReportView {
  return { ...row.report, owner: row.owner, repo: row.repo };
}

export function createReportsStore(client: DbOrTx = db) {
  return {
    async create(input: CreateReportInput): Promise<ReportRow> {
      const [row] = await client
        .insert(reports)
        .values({
          projectId: input.projectId,
          scheduleId: input.scheduleId,
          branch: input.branch,
          periodStart: input.periodStart,
          periodEnd: input.periodEnd,
          content: input.content,
          sourceCommits: input.sourceCommits,
          gateway: input.gateway,
          model: input.model,
          inputTokens: input.inputTokens,
          outputTokens: input.outputTokens,
          estimatedCostUsd:
            input.estimatedCostUsd === null
              ? null
              : input.estimatedCostUsd.toString(),
          promptVersion: input.promptVersion,
          evidenceChars: input.evidenceChars,
          commitsScanned: input.commitsScanned,
          filesTouched: input.filesTouched,
          commitsIncluded: input.commitsIncluded,
        })
        .returning();
      if (!row) throw new Error("Failed to create report");
      return row;
    },

    async list(input: {
      projectId?: string;
      limit?: number;
    } = {}): Promise<ReportView[]> {
      const base = selectReports(client);
      const filtered = input.projectId
        ? base.where(eq(reports.projectId, input.projectId))
        : base;
      const rows = await filtered
        .orderBy(desc(reports.createdAt))
        .limit(input.limit ?? 20);
      return rows.map(toView);
    },

    async getById(id: string): Promise<ReportView | null> {
      const [row] = await selectReports(client)
        .where(eq(reports.id, id))
        .limit(1);
      return row ? toView(row) : null;
    },
  };
}

export const reportsStore = createReportsStore();
