import { and, desc, eq } from "drizzle-orm";
import { db, type DbOrTx } from "@/db/client";
import { projects, type ProjectRow } from "@/db/schema";

export type CreateProjectInput = {
  owner: string;
  repo: string;
  defaultBranch: string;
};

export function createProjectsStore(client: DbOrTx = db) {
  return {
    async list(): Promise<ProjectRow[]> {
      return client.select().from(projects).orderBy(desc(projects.createdAt));
    },

    async getById(id: string): Promise<ProjectRow | null> {
      const [row] = await client
        .select()
        .from(projects)
        .where(eq(projects.id, id))
        .limit(1);
      return row ?? null;
    },

    async getByOwnerRepo(
      owner: string,
      repo: string,
    ): Promise<ProjectRow | null> {
      const [row] = await client
        .select()
        .from(projects)
        .where(and(eq(projects.owner, owner), eq(projects.repo, repo)))
        .limit(1);
      return row ?? null;
    },

    async create(input: CreateProjectInput): Promise<ProjectRow> {
      const [row] = await client
        .insert(projects)
        .values(input)
        .onConflictDoUpdate({
          target: [projects.owner, projects.repo],
          set: {
            defaultBranch: input.defaultBranch,
            updatedAt: new Date(),
          },
        })
        .returning();
      if (!row) throw new Error("Failed to upsert project");
      return row;
    },

    async delete(id: string): Promise<boolean> {
      const rows = await client
        .delete(projects)
        .where(eq(projects.id, id))
        .returning({ id: projects.id });
      return rows.length > 0;
    },
  };
}

export const projectsStore = createProjectsStore();
