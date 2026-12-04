import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db, type DbOrTx } from "@/db/client";
import { usageEvents, type UsageEventRow } from "@/db/schema";

export type RecordUsageInput = {
  projectId: string;
  scheduleId: string | null;
  reportId?: string | null;
  stage?: string;
  gateway: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number | null;
};

export function createUsageStore(client: DbOrTx = db) {
  return {
    async record(input: RecordUsageInput): Promise<UsageEventRow> {
      const [row] = await client
        .insert(usageEvents)
        .values({
          projectId: input.projectId,
          scheduleId: input.scheduleId,
          reportId: input.reportId ?? null,
          stage: input.stage ?? "report",
          gateway: input.gateway,
          model: input.model,
          inputTokens: input.inputTokens,
          outputTokens: input.outputTokens,
          estimatedCostUsd:
            input.estimatedCostUsd === null
              ? null
              : input.estimatedCostUsd.toString(),
        })
        .returning();
      if (!row) throw new Error("Failed to record usage event");
      return row;
    },

    async attachReport(id: string, reportId: string): Promise<void> {
      await client
        .update(usageEvents)
        .set({ reportId })
        .where(eq(usageEvents.id, id));
    },

    async tokensSince(projectId: string, since: Date): Promise<number> {
      const [row] = await client
        .select({
          total: sql<number>`coalesce(sum(coalesce(${usageEvents.inputTokens}, 0) + coalesce(${usageEvents.outputTokens}, 0)), 0)`,
        })
        .from(usageEvents)
        .where(
          and(
            eq(usageEvents.projectId, projectId),
            gte(usageEvents.createdAt, since),
          ),
        );
      return Number(row?.total ?? 0);
    },

    async list(input: {
      projectId?: string;
      limit?: number;
    } = {}): Promise<UsageEventRow[]> {
      const base = client.select().from(usageEvents);
      const filtered = input.projectId
        ? base.where(eq(usageEvents.projectId, input.projectId))
        : base;

      return filtered
        .orderBy(desc(usageEvents.createdAt))
        .limit(input.limit ?? 100);
    },
  };
}

export const usageStore = createUsageStore();
