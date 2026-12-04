import { describe, expect, it, vi } from "vitest";
import { buildEvidence } from "@/evidence/build";
import type { CommitDiff } from "@/git/commit-diff";
import type { LocalCommit } from "@/git/git-reader";

function makeCommit(sha: string, message: string): LocalCommit {
  return {
    sha,
    message,
    author: "dev",
    date: "2026-01-02T00:00:00.000Z",
    tree: "tree",
    parentSha: null,
  };
}

function makeDiff(patch: string, files: string[]): CommitDiff {
  return {
    stat: files.map((file) => `${file} | +1 -1`).join("\n"),
    patch,
    filesChanged: files,
    additions: 1,
    deletions: 1,
    binaryFiles: 0,
    truncated: false,
    hash: "hash",
  };
}

const URL = (sha: string) => `https://github.com/owner/repo/commit/${sha}`;

describe("buildEvidence", () => {
  it("builds blocks and snapshots from commits and diffs", async () => {
    const commits = [
      makeCommit("a".repeat(40), "feat: add thing"),
      makeCommit("b".repeat(40), "fix: bug"),
    ];
    const readDiff = vi.fn(async (commit: LocalCommit) =>
      makeDiff(
        `diff --git a/src/${commit.sha.slice(0, 1)}.ts b/src/${commit.sha.slice(0, 1)}.ts`,
        [`src/${commit.sha.slice(0, 1)}.ts`],
      ),
    );

    const result = await buildEvidence({
      commits,
      readDiff,
      commitUrl: URL,
      maxChars: 10_000,
    });

    expect(result.text).toContain("feat: add thing");
    expect(result.text).toContain("fix: bug");
    expect(result.commits).toHaveLength(2);
    expect(result.commits[0]?.filesChanged).toEqual(["src/a.ts"]);
    expect(result.commits[0]?.url).toBe(URL(commits[0]!.sha));
    expect(result.truncated).toBe(false);
    expect(result.chars).toBe(result.text.length);
  });

  it("drops commits with no reviewable diff", async () => {
    const result = await buildEvidence({
      commits: [makeCommit("c".repeat(40), "chore: empty")],
      readDiff: async () => null,
      commitUrl: URL,
      maxChars: 10_000,
    });

    expect(result.text).toBe("");
    expect(result.commits).toEqual([]);
    expect(result.truncated).toBe(false);
  });

  it("truncates when the budget is too small", async () => {
    const commits = [makeCommit("d".repeat(40), "feat: large change")];
    const readDiff = async () =>
      makeDiff("x".repeat(5_000), ["src/large.ts"]);

    const result = await buildEvidence({
      commits,
      readDiff,
      commitUrl: URL,
      maxChars: 200,
    });

    expect(result.truncated).toBe(true);
    expect(result.chars).toBeLessThanOrEqual(200);
    expect(result.commits).toHaveLength(1);
  });

  it("limits the number of commits", async () => {
    const commits = [
      makeCommit("e".repeat(40), "one"),
      makeCommit("f".repeat(40), "two"),
    ];

    const result = await buildEvidence({
      commits,
      readDiff: async () => makeDiff("+a", ["src/a.ts"]),
      commitUrl: URL,
      maxChars: 10_000,
      maxCommits: 1,
    });

    expect(result.commits).toHaveLength(1);
    expect(result.truncated).toBe(true);
  });

  it("returns empty evidence for no commits", async () => {
    const result = await buildEvidence({
      commits: [],
      readDiff: async () => null,
      commitUrl: URL,
      maxChars: 10_000,
    });

    expect(result).toEqual({
      text: "",
      commits: [],
      chars: 0,
      truncated: false,
    });
  });
});
