import type { CommitDiff } from "@/git/commit-diff";
import type { LocalCommit } from "@/git/git-reader";
import type { SourceCommitSnapshot } from "@/db/schema";

const MAX_MESSAGE_CHARS = 2_000;

export type EvidenceInput = {
  commits: LocalCommit[];
  readDiff: (commit: LocalCommit) => Promise<CommitDiff | null>;
  commitUrl: (sha: string) => string;
  maxChars: number;
  maxCommits?: number;
};

export type EvidenceResult = {
  text: string;
  commits: SourceCommitSnapshot[];
  chars: number;
  truncated: boolean;
};

function snapshotOf(
  commit: LocalCommit,
  diff: CommitDiff | null,
  url: string,
): SourceCommitSnapshot {
  return {
    sha: commit.sha,
    author: commit.author || null,
    committedAt: commit.date,
    message: commit.message.slice(0, MAX_MESSAGE_CHARS),
    url,
    filesChanged: diff?.filesChanged ?? [],
    additions: diff?.additions ?? 0,
    deletions: diff?.deletions ?? 0,
  };
}

function blockOf(
  commit: LocalCommit,
  diff: CommitDiff,
  snapshot: SourceCommitSnapshot,
): string {
  const header = [
    `### ${commit.sha.slice(0, 8)} ${commit.date} ${commit.author}`,
    snapshot.message || "(no commit message)",
  ];
  header.push(`files: +${diff.additions} -${diff.deletions}`);
  header.push(diff.stat);
  header.push(diff.patch);
  if (diff.truncated) header.push("... [commit diff truncated]");
  return header.join("\n");
}

export async function buildEvidence(
  input: EvidenceInput,
): Promise<EvidenceResult> {
  const maxCommits = input.maxCommits ?? input.commits.length;
  const selected = input.commits.slice(0, maxCommits);
  const blocks: string[] = [];
  const commits: SourceCommitSnapshot[] = [];
  let chars = 0;
  let truncated = input.commits.length > selected.length;

  for (const commit of selected) {
    const diff = await input.readDiff(commit);
    if (!diff) continue;
    const snapshot = snapshotOf(commit, diff, input.commitUrl(commit.sha));
    const block = blockOf(commit, diff, snapshot);
    const separator = blocks.length > 0 ? 2 : 0;

    if (chars + separator + block.length > input.maxChars) {
      if (blocks.length === 0) {
        const piece = block.slice(0, input.maxChars);
        blocks.push(piece);
        commits.push(snapshot);
        chars = piece.length;
      }
      truncated = true;
      break;
    }

    blocks.push(block);
    commits.push(snapshot);
    chars += separator + block.length;
  }

  const text = blocks.join("\n\n");

  return {
    text,
    commits,
    chars: text.length,
    truncated,
  };
}
