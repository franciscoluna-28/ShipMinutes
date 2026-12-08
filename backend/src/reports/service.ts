import { env } from "@/shared/config/env";
import { httpErrors } from "@/shared/errors";
import { logger } from "@/shared/logger";
import { projectsStore } from "@/api/projects/store";
import { aiGateway } from "@/ai/gateway";
import { estimateCostUsd } from "@/ai/pricing";
import { resolveAIModel } from "@/ai/providers";
import { normalizeCitations } from "@/ai/report-schema";
import {
  buildEvidence,
  type EvidenceResult,
} from "@/evidence/build";
import { buildReportMessages, REPORT_PROMPT_VERSION } from "@/reports/prompt";
import {
  resolveCalendarPeriod,
  resolveQueryWindow,
  type ReportCadence,
} from "@/reports/period";
import {
  createReportsStore,
  reportsStore,
  type ReportView,
} from "@/reports/store";
import { usageService } from "@/usage/service";
import { gitWorkspaceService } from "@/git/workspace";
import { githubCommitUrl } from "@/github/urls";
import type { ReportContent } from "@/db/schema";

export class ReportBudgetExceededError extends Error {
  readonly code = "BudgetExceeded";

  constructor(projectId: string) {
    super(`Daily token budget exceeded for project ${projectId}`);
  }
}

export type ReportDTO = {
  id: string;
  projectId: string;
  scheduleId: string | null;
  owner: string;
  repo: string;
  branch: string;
  periodStart: string;
  periodEnd: string;
  content: ReportContent;
  sourceCommits: ReportView["sourceCommits"];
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

export type GenerateReportInput = {
  projectId: string;
  branch: string;
  cadence: ReportCadence;
  lastSuccessAt: Date | null;
  timezone?: string;
  gateway?: string | null;
  model?: string | null;
  scheduleId?: string | null;
  now?: Date;
};

type ReportsServiceDeps = {
  projects: Pick<typeof projectsStore, "getById">;
  reports: ReturnType<typeof createReportsStore>;
  usage: Pick<typeof usageService, "record" | "attachReport" | "tokensToday">;
  ai: Pick<typeof aiGateway, "generateReport">;
  workspace: Pick<typeof gitWorkspaceService, "open">;
  now: () => Date;
  maxEvidenceChars: number;
  shallowDays: number;
  dailyTokenBudget: number;
};

const defaultDeps: ReportsServiceDeps = {
  projects: projectsStore,
  reports: reportsStore,
  usage: usageService,
  ai: aiGateway,
  workspace: gitWorkspaceService,
  now: () => new Date(),
  maxEvidenceChars: env.REPORT_MAX_EVIDENCE_CHARS,
  shallowDays: env.REPORT_SHALLOW_DAYS,
  dailyTokenBudget: env.REPORT_DAILY_TOKEN_BUDGET,
};

function toDTO(row: ReportView): ReportDTO {
  return {
    id: row.id,
    projectId: row.projectId,
    scheduleId: row.scheduleId,
    owner: row.owner,
    repo: row.repo,
    branch: row.branch,
    periodStart: row.periodStart.toISOString(),
    periodEnd: row.periodEnd.toISOString(),
    content: row.content,
    sourceCommits: row.sourceCommits,
    gateway: row.gateway,
    model: row.model,
    inputTokens: row.inputTokens,
    outputTokens: row.outputTokens,
    estimatedCostUsd: row.estimatedCostUsd,
    promptVersion: row.promptVersion,
    evidenceChars: row.evidenceChars,
    commitsScanned: row.commitsScanned,
    filesTouched: row.filesTouched,
    commitsIncluded: row.commitsIncluded,
    createdAt: row.createdAt.toISOString(),
  };
}

function emptyContent(stats: {
  commitsScanned: number;
  filesTouched: number;
}): ReportContent {
  if (stats.commitsScanned === 0) {
    return {
      summary: "No commits in this period.",
      sections: [],
    };
  }
  const commitWord = stats.commitsScanned === 1 ? "commit" : "commits";
  const fileWord = stats.filesTouched === 1 ? "file" : "files";
  return {
    summary: `Scanned ${stats.commitsScanned} ${commitWord} across ${stats.filesTouched} ${fileWord}. Nothing reviewable this period.`,
    sections: [],
  };
}

export function createReportsService(
  overrides: Partial<ReportsServiceDeps> = {},
) {
  const deps: ReportsServiceDeps = { ...defaultDeps, ...overrides };

  async function generateReport(
    input: GenerateReportInput,
  ): Promise<ReportDTO> {
    if (env.SAMPLE_MODE) {
      throw httpErrors.conflict(
        "Sample mode: report generation is disabled",
      );
    }

    const project = await deps.projects.getById(input.projectId);
    if (!project) throw httpErrors.notFound("Project not found");

    const resolved = resolveAIModel({
      gateway: input.gateway,
      model: input.model,
    });

    if (deps.dailyTokenBudget > 0) {
      const used = await deps.usage.tokensToday(project.id);
      if (used >= deps.dailyTokenBudget) {
        throw new ReportBudgetExceededError(project.id);
      }
    }

    const now = input.now ?? deps.now();
    const query = resolveQueryWindow({
      cadence: input.cadence,
      lastSuccessAt: input.lastSuccessAt,
      now,
      shallowDays: deps.shallowDays,
    });
    const period = resolveCalendarPeriod({
      cadence: input.cadence,
      at: now,
      timezone: input.timezone ?? "UTC",
    });

    const workspace = await deps.workspace.open({
      owner: project.owner,
      repo: project.repo,
      branch: input.branch,
    });

    try {
      let windowStart = query.since;
      let commits = await workspace.listCommits({
        since: windowStart,
        until: query.until,
      });

      if (
        query.firstRun &&
        commits.length === 0 &&
        query.shallowStart.getTime() < windowStart.getTime()
      ) {
        windowStart = query.shallowStart;
        commits = await workspace.listCommits({
          since: windowStart,
          until: query.until,
        });
      }

      const commitsScanned = commits.length;
      const filesTouched =
        commitsScanned === 0
          ? 0
          : (
              await workspace.changedFiles({
                since: windowStart,
                until: query.until,
              })
            ).size;

      const evidence: EvidenceResult = await buildEvidence({
        commits,
        readDiff: (commit) =>
          workspace.diff({ sha: commit.sha, parentSha: commit.parentSha }),
        commitUrl: (sha) =>
          githubCommitUrl(project.owner, project.repo, sha),
        maxChars: deps.maxEvidenceChars,
      });

      if (evidence.commits.length === 0) {
        const row = await deps.reports.create({
          projectId: project.id,
          scheduleId: input.scheduleId ?? null,
          branch: input.branch,
          periodStart: period.start,
          periodEnd: period.end,
          content: emptyContent({ commitsScanned, filesTouched }),
          sourceCommits: [],
          gateway: resolved.gateway,
          model: resolved.model,
          inputTokens: null,
          outputTokens: null,
          estimatedCostUsd: null,
          promptVersion: REPORT_PROMPT_VERSION,
          evidenceChars: 0,
          commitsScanned,
          filesTouched,
          commitsIncluded: 0,
        });
        return toDTO({ ...row, owner: project.owner, repo: project.repo });
      }

      const messages = buildReportMessages({
        repository: `${project.owner}/${project.repo}`,
        branch: input.branch,
        periodStart: period.start,
        periodEnd: period.end,
        evidence: evidence.text,
        commitsCount: evidence.commits.length,
        truncated: evidence.truncated,
      });

      const result = await deps.ai.generateReport({
        gateway: resolved.gateway,
        model: resolved.model,
        system: messages.system,
        prompt: messages.prompt,
      });

      const content = normalizeCitations(result.content, evidence.commits);
      const estimatedCostUsd = estimateCostUsd({
        model: resolved.model,
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
      });

      const usageRow = await deps.usage.record({
        projectId: project.id,
        scheduleId: input.scheduleId ?? null,
        gateway: resolved.gateway,
        model: resolved.model,
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
        estimatedCostUsd,
      });

      const row = await deps.reports.create({
        projectId: project.id,
        scheduleId: input.scheduleId ?? null,
        branch: input.branch,
        periodStart: period.start,
        periodEnd: period.end,
        content,
        sourceCommits: evidence.commits,
        gateway: resolved.gateway,
        model: resolved.model,
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
        estimatedCostUsd,
        promptVersion: REPORT_PROMPT_VERSION,
        evidenceChars: evidence.chars,
        commitsScanned,
        filesTouched,
        commitsIncluded: evidence.commits.length,
      });

      try {
        await deps.usage.attachReport(usageRow.id, row.id);
      } catch (error) {
        logger.warn(
          { usageId: usageRow.id, reportId: row.id, err: (error as Error).message },
          "failed to link usage event to report",
        );
      }

      return toDTO({ ...row, owner: project.owner, repo: project.repo });
    } finally {
      await workspace.dispose();
    }
  }

  async function listReports(
    input: { projectId?: string; limit?: number } = {},
  ): Promise<ReportDTO[]> {
    const rows = await deps.reports.list(input);
    return rows.map(toDTO);
  }

  async function getReport(id: string): Promise<ReportDTO> {
    const row = await deps.reports.getById(id);
    if (!row) throw httpErrors.notFound("Report not found");
    return toDTO(row);
  }

  return {
    generateReport,
    listReports,
    getReport,
  };
}

export const reportsService = createReportsService();
