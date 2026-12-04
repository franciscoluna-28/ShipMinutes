import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { env } from "@/shared/config/env";
import { httpErrors } from "@/shared/errors";
import { logger } from "@/shared/logger";
import { githubAuthEnv, runGit } from "@/git/git";
import {
  listChangedFilesInRange,
  listCommitsInRange,
  type LocalCommit,
} from "@/git/git-reader";
import {
  buildDiff,
  DIFF_PATHSPECS,
  parseNumstat,
  type CommitDiff,
} from "@/git/commit-diff";

export type GitWorkspaceRef = {
  owner: string;
  repo: string;
  branch: string;
  token?: string | null;
};

export type GitWorkspace = {
  dir: string;
  tipSha: string;
  listCommits(opts: {
    since?: Date;
    until?: Date;
    maxCount?: number;
  }): Promise<LocalCommit[]>;
  changedFiles(opts: { since?: Date; until?: Date }): Promise<Set<string>>;
  diff(commit: {
    sha: string;
    parentSha: string | null;
  }): Promise<CommitDiff | null>;
  dispose(): Promise<void>;
};

type GitWorkspaceDeps = {
  runGit: typeof runGit;
  authEnv: typeof githubAuthEnv;
  listCommitsInRange: typeof listCommitsInRange;
  listChangedFilesInRange: typeof listChangedFilesInRange;
  workspaceRoot: string;
  remoteUrl: (ref: GitWorkspaceRef) => string;
  shallowDays: number;
};

const TRANSFER_TIMEOUT_MS = 10 * 60 * 1000;

function defaultRemoteUrl(ref: GitWorkspaceRef): string {
  return `https://github.com/${ref.owner}/${ref.repo}.git`;
}

const defaultDeps: GitWorkspaceDeps = {
  runGit,
  authEnv: githubAuthEnv,
  listCommitsInRange,
  listChangedFilesInRange,
  workspaceRoot: path.join(os.tmpdir(), "shipminutes"),
  remoteUrl: defaultRemoteUrl,
  shallowDays: env.REPORT_SHALLOW_DAYS,
};

export function createGitWorkspaceService(
  overrides: Partial<GitWorkspaceDeps> = {},
) {
  const deps: GitWorkspaceDeps = { ...defaultDeps, ...overrides };

  async function open(ref: GitWorkspaceRef): Promise<GitWorkspace> {
    const token = ref.token ?? env.GITHUB_TOKEN;
    const auth = deps.authEnv(token);
    const url = deps.remoteUrl(ref);
    const dir = path.join(deps.workspaceRoot, randomUUID());
    const shallowSince =
      deps.shallowDays > 0
        ? new Date(Date.now() - deps.shallowDays * 86_400_000).toISOString()
        : null;

    await fs.mkdir(deps.workspaceRoot, { recursive: true });

    const baseArgs = [
      "clone",
      "--single-branch",
      "--branch",
      ref.branch,
      "--no-checkout",
      "--filter=blob:none",
    ];

    const clone = (args: string[]) =>
      deps.runGit({
        args,
        env: auth,
        timeoutMs: TRANSFER_TIMEOUT_MS,
        label: "git clone",
      });

    const failClone = (error: unknown): never => {
      if ((error as { code?: string }).code === "BranchNotFound") {
        throw httpErrors.notFound(`Branch not found: ${ref.branch}`);
      }
      throw error;
    };

    try {
      await clone([
        ...baseArgs,
        ...(shallowSince ? [`--shallow-since=${shallowSince}`] : []),
        url,
        dir,
      ]);
    } catch (error) {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
      if (
        !shallowSince ||
        (error as { code?: string }).code === "BranchNotFound"
      ) {
        return failClone(error);
      }

      logger.warn(
        {
          owner: ref.owner,
          repo: ref.repo,
          branch: ref.branch,
          err: (error as Error).message,
        },
        "shallow clone failed; retrying without shallow history",
      );

      try {
        await clone([...baseArgs, url, dir]);
      } catch (fallbackError) {
        await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
        return failClone(fallbackError);
      }
    }

    let tipSha: string;
    try {
      tipSha = (
        await deps.runGit({ cwd: dir, args: ["rev-parse", ref.branch] })
      ).trim();
    } catch (error) {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
      throw error;
    }

    logger.info(
      { owner: ref.owner, repo: ref.repo, branch: ref.branch, tipSha },
      "git workspace ready",
    );

    let disposed = false;

    return {
      dir,
      tipSha,

      listCommits(opts) {
        return deps.listCommitsInRange({
          dir,
          ref: ref.branch,
          since: opts.since,
          until: opts.until,
          maxCount: opts.maxCount,
          env: auth,
        });
      },

      changedFiles(opts) {
        return deps.listChangedFilesInRange({
          dir,
          ref: ref.branch,
          since: opts.since,
          until: opts.until,
          env: auth,
        });
      },

      async diff(commit) {
        const baseArgs = commit.parentSha
          ? ["diff", "--no-renames", commit.parentSha, commit.sha]
          : [
              "diff-tree",
              "--root",
              "--no-commit-id",
              "--no-renames",
              "-r",
              commit.sha,
            ];
        const pathspecs = ["--", ...DIFF_PATHSPECS];

        const numstat = await deps.runGit({
          cwd: dir,
          args: [
            ...baseArgs,
            "--numstat",
            "--no-color",
            "--no-ext-diff",
            ...pathspecs,
          ],
          env: auth,
          label: "git diff --numstat",
        });
        const files = parseNumstat(numstat);
        if (files.length === 0) return null;

        const patch = await deps.runGit({
          cwd: dir,
          args: [
            ...baseArgs,
            "--patch",
            "--unified=3",
            "--no-color",
            "--no-ext-diff",
            ...pathspecs,
          ],
          env: auth,
          label: "git diff --patch",
        });

        return buildDiff(files, patch, env.REPORT_MAX_DIFF_CHARS_PER_COMMIT);
      },

      async dispose() {
        if (disposed) return;
        disposed = true;
        try {
          await fs.rm(dir, { recursive: true, force: true });
        } catch (error) {
          logger.warn(
            { dir, err: (error as Error).message },
            "workspace cleanup failed",
          );
        }
      },
    };
  }

  async function sweep(): Promise<void> {
    let entries: string[];
    try {
      entries = await fs.readdir(deps.workspaceRoot);
    } catch {
      return;
    }

    await Promise.all(
      entries.map(async (entry) => {
        const dir = path.join(deps.workspaceRoot, entry);
        await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
      }),
    );

    if (entries.length > 0) {
      logger.info({ count: entries.length }, "stale workspaces swept");
    }
  }

  return { open, sweep };
}

export const gitWorkspaceService = createGitWorkspaceService();
