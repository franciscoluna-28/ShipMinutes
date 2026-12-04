import {
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  lte,
} from "drizzle-orm";
import { db, type DbOrTx } from "@/db/client";
import {
  projects,
  reportSchedules,
  type ReportScheduleRow,
} from "@/db/schema";

export type ScheduleView = ReportScheduleRow & {
  owner: string;
  repo: string;
};

const scheduleColumns = getTableColumns(reportSchedules);
const projectColumns = {
  owner: projects.owner,
  repo: projects.repo,
};

export function createScheduleStore(client: DbOrTx = db) {
  return {
    async listSchedules(): Promise<ScheduleView[]> {
      return client
        .select({ ...scheduleColumns, ...projectColumns })
        .from(reportSchedules)
        .innerJoin(projects, eq(projects.id, reportSchedules.projectId))
        .orderBy(desc(reportSchedules.createdAt));
    },

    async getSchedule(id: string): Promise<ReportScheduleRow | null> {
      const [row] = await client
        .select()
        .from(reportSchedules)
        .where(eq(reportSchedules.id, id))
        .limit(1);
      return row ?? null;
    },

    async getScheduleView(id: string): Promise<ScheduleView | null> {
      const [row] = await client
        .select({ ...scheduleColumns, ...projectColumns })
        .from(reportSchedules)
        .innerJoin(projects, eq(projects.id, reportSchedules.projectId))
        .where(eq(reportSchedules.id, id))
        .limit(1);
      return row ?? null;
    },

    async getScheduleByProjectBranch(
      projectId: string,
      branch: string,
    ): Promise<ReportScheduleRow | null> {
      const [row] = await client
        .select()
        .from(reportSchedules)
        .where(
          and(
            eq(reportSchedules.projectId, projectId),
            eq(reportSchedules.branch, branch),
          ),
        )
        .limit(1);
      return row ?? null;
    },

    async createSchedule(
      input: typeof reportSchedules.$inferInsert,
    ): Promise<ReportScheduleRow> {
      const [row] = await client
        .insert(reportSchedules)
        .values(input)
        .returning();
      if (!row) throw new Error("Failed to create schedule");
      return row;
    },

    async updateSchedule(
      id: string,
      patch: Partial<typeof reportSchedules.$inferInsert>,
    ): Promise<ReportScheduleRow | null> {
      const [row] = await client
        .update(reportSchedules)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(reportSchedules.id, id))
        .returning();
      return row ?? null;
    },

    async deleteSchedule(id: string): Promise<boolean> {
      const rows = await client
        .delete(reportSchedules)
        .where(eq(reportSchedules.id, id))
        .returning({ id: reportSchedules.id });
      return rows.length > 0;
    },

    async listDueSchedules(
      now: Date,
      limit = 5,
    ): Promise<ReportScheduleRow[]> {
      return client
        .select()
        .from(reportSchedules)
        .where(
          and(
            eq(reportSchedules.enabled, true),
            eq(reportSchedules.running, false),
            lte(reportSchedules.nextRunAt, now),
          ),
        )
        .orderBy(asc(reportSchedules.nextRunAt))
        .limit(limit);
    },

    async claimSchedule(input: {
      id: string;
      nextRunAt: Date;
      now: Date;
    }): Promise<ReportScheduleRow | null> {
      const [row] = await client
        .update(reportSchedules)
        .set({
          nextRunAt: input.nextRunAt,
          running: true,
          lastError: null,
          updatedAt: input.now,
        })
        .where(
          and(
            eq(reportSchedules.id, input.id),
            eq(reportSchedules.running, false),
            lte(reportSchedules.nextRunAt, input.now),
          ),
        )
        .returning();
      return row ?? null;
    },

    async markScheduleRunning(input: {
      id: string;
      now: Date;
      nextRunAt?: Date;
    }): Promise<ReportScheduleRow | null> {
      const [row] = await client
        .update(reportSchedules)
        .set({
          ...(input.nextRunAt ? { nextRunAt: input.nextRunAt } : {}),
          running: true,
          lastError: null,
          updatedAt: input.now,
        })
        .where(
          and(
            eq(reportSchedules.id, input.id),
            eq(reportSchedules.running, false),
          ),
        )
        .returning();
      return row ?? null;
    },

    async markScheduleSucceeded(input: {
      id: string;
      lastSuccessAt: Date;
      now: Date;
    }): Promise<void> {
      await client
        .update(reportSchedules)
        .set({
          running: false,
          lastSuccessAt: input.lastSuccessAt,
          lastError: null,
          updatedAt: input.now,
        })
        .where(eq(reportSchedules.id, input.id));
    },

    async markScheduleFailed(input: {
      id: string;
      error: string;
      nextRunAt: Date;
      now: Date;
    }): Promise<void> {
      await client
        .update(reportSchedules)
        .set({
          running: false,
          lastError: input.error,
          nextRunAt: input.nextRunAt,
          updatedAt: input.now,
        })
        .where(eq(reportSchedules.id, input.id));
    },

    async markInterruptedSchedulesFailed(input: {
      now: Date;
      error: string;
    }): Promise<number> {
      const rows = await client
        .update(reportSchedules)
        .set({
          running: false,
          lastError: input.error,
          nextRunAt: input.now,
          updatedAt: input.now,
        })
        .where(eq(reportSchedules.running, true))
        .returning({ id: reportSchedules.id });
      return rows.length;
    },
  };
}

export const scheduleStore = createScheduleStore();
