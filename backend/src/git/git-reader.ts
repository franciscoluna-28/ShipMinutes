import { logger } from "@/shared/logger";
import { runGit } from "@/git/git";
import { isExcludedPath } from "@/git/commit-diff";

export type LocalCommit = {
  sha: string;
  message: string;
  author: string;
  date: string;
  tree: string;
  parentSha: string | null;
};

const FORMAT = "%H%x1f%an%x1f%ae%x1f%at%x1f%T%x1f%P%x1f%B";

export async function listCommitsInRange(opts: {
  dir: string;
  ref: string;
  since?: Date;
  until?: Date;
  maxCount?: number;
  env?: Record<string, string>;
}): Promise<LocalCommit[]> {
  const start = performance.now();
  const sinceMs = opts.since?.getTime();

  const args = ["--no-pager", "log"];
  if (sinceMs !== undefined) {
    args.push(`--since=@${Math.floor(sinceMs / 1000)}`);
  }
  if (opts.maxCount !== undefined && opts.maxCount > 0) {
    args.push("-n", String(opts.maxCount));
  }
  args.push("-z", `--pretty=format:${FORMAT}`, opts.ref);

  const stdout = await runGit({
    cwd: opts.dir,
    args,
    env: opts.env,
    label: "git log",
  });

  const untilMs = opts.until?.getTime();
  const commits: LocalCommit[] = [];
  for (const record of stdout.split("\0")) {
    const [sha, author, email, at, tree, parents, ...msgParts] =
      record.split("\x1f");
    if (!sha) continue;
    const atMs = Number(at) * 1000;
    if (Number.isNaN(atMs)) continue;
    if (sinceMs !== undefined && atMs < sinceMs) continue;
    if (untilMs !== undefined && atMs > untilMs) continue;
    commits.push({
      sha,
      message: (msgParts.join("\x1f") ?? "").trim(),
      author: author || email,
      date: new Date(atMs).toISOString(),
      tree,
      parentSha: parents?.split(" ")[0] || null,
    });
  }

  logger.info(
    {
      dir: opts.dir,
      ref: opts.ref,
      since: opts.since?.toISOString(),
      until: opts.until?.toISOString(),
      commitsFound: commits.length,
      durationMs: Math.round(performance.now() - start),
    },
    "listCommitsInRange complete",
  );

  return commits;
}

/**
 * Distinct, non-excluded file paths touched by every commit in the range.
 * One `git log --name-only` pass, no blobs or patches.
 */
export async function listChangedFilesInRange(opts: {
  dir: string;
  ref: string;
  since?: Date;
  until?: Date;
  env?: Record<string, string>;
}): Promise<Set<string>> {
  const sinceMs = opts.since?.getTime();
  const untilMs = opts.until?.getTime();

  const args = [
    "--no-pager",
    "log",
    "--name-only",
    "--no-renames",
    "--pretty=format:%x1e%at",
  ];
  if (sinceMs !== undefined) {
    args.push(`--since=@${Math.floor(sinceMs / 1000)}`);
  }
  args.push(opts.ref);

  const stdout = await runGit({
    cwd: opts.dir,
    args,
    env: opts.env,
    label: "git log --name-only",
  });

  const files = new Set<string>();
  for (const record of stdout.split("\x1e")) {
    const [at, ...paths] = record.split("\n");
    const atMs = Number(at) * 1000;
    if (!at) continue;
    if (Number.isNaN(atMs)) continue;
    if (sinceMs !== undefined && atMs < sinceMs) continue;
    if (untilMs !== undefined && atMs > untilMs) continue;
    for (const line of paths) {
      const path = line.trim();
      if (!path || isExcludedPath(path)) continue;
      files.add(path);
    }
  }
  return files;
}
