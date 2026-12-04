import { describe, expect, it, vi } from "vitest";
import type { CommitDiff } from "@/git/commit-diff";
import type { LocalCommit } from "@/git/git-reader";
import type { GitWorkspace } from "@/git/workspace";
import type { ProjectRow } from "@/db/schema";
import {
  createReportsService,
  ReportBudgetExceededError,
} from "@/reports/service";
import {
  createReportsStore,
  type CreateReportInput,
} from "@/reports/store";

type ServiceDeps = Required<
  NonNullable<Parameters<typeof createReportsService>[0]>
>;

const PROJECT: ProjectRow = {
  id: "p1",
  owner: "owner",
  repo: "repo",
  defaultBranch: "main",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

const FULL_SHA = "a".repeat(40);

const COMMIT: LocalCommit = {
  sha: FULL_SHA,
  message: "feat: add export",
  author: "dev",
  date: "2026-03-04T10:00:00.000Z",
  tree: "tree",
  parentSha: null,
};

const DIFF: CommitDiff = {
  stat: "src/app.ts | +1 -1",
  patch: "+export const a = 2;",
  filesChanged: ["src/app.ts"],
  additions: 1,
  deletions: 1,
  binaryFiles: 0,
  truncated: false,
  hash: "hash",
};

const AI_CONTENT = {
  summary: "Added the export flow.",
  sections: [
    {
      key: "shipped" as const,
      title: "Shipped",
      items: [{ text: "Added the export flow.", commitShas: ["aaaaaaaa"] }],
    },
  ],
};

function makeWorkspace(
  commits: LocalCommit[] = [COMMIT],
  diff: CommitDiff | null = DIFF,
): GitWorkspace {
  return {
    dir: "/tmp/workspace",
    tipSha: "tip",
    listCommits: vi.fn(async () => commits),
    changedFiles: vi.fn(async () => new Set(["src/app.ts"])),
    diff: vi.fn(async () => diff),
    dispose: vi.fn(async () => {}),
  } as unknown as GitWorkspace;
}

function makeReportsStore() {
  return {
    create: vi.fn(async (input: CreateReportInput) => ({
      id: "r1",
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
          : String(input.estimatedCostUsd),
      promptVersion: input.promptVersion,
      evidenceChars: input.evidenceChars,
      commitsScanned: input.commitsScanned,
      filesTouched: input.filesTouched,
      commitsIncluded: input.commitsIncluded,
      createdAt: new Date("2026-03-04T12:00:00.000Z"),
    })),
    list: vi.fn(async () => []),
    getById: vi.fn(async () => null),
  } as unknown as ReturnType<typeof createReportsStore>;
}

function makeUsage(tokensToday = 0) {
  return {
    record: vi.fn(async (input: Record<string, unknown>) => ({
      id: "u1",
      ...input,
      createdAt: new Date("2026-03-04T12:00:00.000Z"),
    })),
    attachReport: vi.fn(async () => {}),
    tokensToday: vi.fn(async () => tokensToday),
  } as unknown as ServiceDeps["usage"];
}

function makeHarness(
  overrides: Partial<ServiceDeps> = {},
  workspace: GitWorkspace = makeWorkspace(),
) {
  const reports = makeReportsStore();
  const usage = makeUsage();
  const ai = {
    generateReport: vi.fn(async () => ({
      content: AI_CONTENT,
      text: "{}",
      usage: { inputTokens: 100, outputTokens: 20 },
    })),
  } as unknown as ServiceDeps["ai"];
  const workspaceService = {
    open: vi.fn(async () => workspace),
  } as unknown as ServiceDeps["workspace"];

  const deps: ServiceDeps = {
    projects: {
      getById: vi.fn(async () => PROJECT),
    } as unknown as ServiceDeps["projects"],
    reports,
    usage,
    ai,
    workspace: workspaceService,
    now: () => new Date("2026-03-04T12:00:00.000Z"),
    maxEvidenceChars: 60_000,
    shallowDays: 100,
    dailyTokenBudget: 0,
    ...overrides,
  };

  return {
    service: createReportsService(deps),
    deps,
    reports,
    usage,
    ai,
    workspaceService,
  };
}

const INPUT = {
  projectId: "p1",
  branch: "main",
  cadence: "daily" as const,
  lastSuccessAt: null,
};

describe("reports service", () => {
  it("generates, meters, stores, and links a report", async () => {
    const harness = makeHarness();
    const report = await harness.service.generateReport(INPUT);

    expect(harness.ai.generateReport).toHaveBeenCalledOnce();
    expect(harness.usage.record).toHaveBeenCalledOnce();
    expect(harness.reports.create).toHaveBeenCalledOnce();
    expect(harness.usage.attachReport).toHaveBeenCalledWith("u1", "r1");
    expect(report.content.sections[0]?.items[0]?.commitShas).toEqual([
      FULL_SHA,
    ]);
    expect(report.sourceCommits[0]?.sha).toBe(FULL_SHA);
    expect(report.commitsScanned).toBe(1);
    expect(report.filesTouched).toBe(1);
    expect(report.commitsIncluded).toBe(1);

    const recordOrder = vi.mocked(harness.usage.record).mock
      .invocationCallOrder[0];
    const createOrder = vi.mocked(harness.reports.create).mock
      .invocationCallOrder[0];
    expect(recordOrder).toBeLessThan(createOrder!);
  });

  it("stores an honest empty report without calling the model", async () => {
    const harness = makeHarness(
      {},
      makeWorkspace([], null),
    );
    const report = await harness.service.generateReport(INPUT);

    expect(harness.ai.generateReport).not.toHaveBeenCalled();
    expect(harness.usage.record).not.toHaveBeenCalled();
    expect(harness.reports.create).toHaveBeenCalledOnce();
    expect(report.content.summary).toBe("No commits in this period.");
    expect(report.commitsScanned).toBe(0);
    expect(report.filesTouched).toBe(0);
    expect(report.commitsIncluded).toBe(0);
  });

  it("names scanned commits and files when nothing is reviewable", async () => {
    const listCommits = vi.fn(async () => [COMMIT]);
    const workspace = {
      ...makeWorkspace(),
      listCommits,
      changedFiles: vi.fn(async () => new Set(["src/app.ts", "src/utils.ts"])),
      diff: vi.fn(async () => null),
    } as unknown as GitWorkspace;
    const harness = makeHarness({}, workspace);

    const report = await harness.service.generateReport(INPUT);

    expect(harness.ai.generateReport).not.toHaveBeenCalled();
    expect(report.content.summary).toBe(
      "Scanned 1 commit across 2 files. Nothing reviewable this period.",
    );
    expect(report.commitsScanned).toBe(1);
    expect(report.commitsIncluded).toBe(0);
  });

  it("widens a first run once when the initial window is empty", async () => {
    const listCommits = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([COMMIT]);
    const workspace = {
      ...makeWorkspace(),
      listCommits,
    } as unknown as GitWorkspace;
    const harness = makeHarness({}, workspace);

    await harness.service.generateReport(INPUT);

    expect(listCommits).toHaveBeenCalledTimes(2);
    expect(
      listCommits.mock.calls[1]?.[0]?.since.toISOString(),
    ).toBe("2025-11-24T12:00:00.000Z");
    expect(harness.ai.generateReport).toHaveBeenCalledOnce();
  });

  it("refuses to call the model over the daily budget", async () => {
    const harness = makeHarness({
      dailyTokenBudget: 100,
      usage: makeUsage(100),
    });

    await expect(harness.service.generateReport(INPUT)).rejects.toBeInstanceOf(
      ReportBudgetExceededError,
    );
    expect(harness.workspaceService.open).not.toHaveBeenCalled();
    expect(harness.ai.generateReport).not.toHaveBeenCalled();
  });
});
