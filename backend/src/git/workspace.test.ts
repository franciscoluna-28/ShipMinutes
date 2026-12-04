import { afterEach, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createGitWorkspaceService } from "@/git/workspace";
import { addFile, commit, initRepo } from "@/git/git-fixtures";

let origin: string;
let workspaceRoot: string;

function service() {
  return createGitWorkspaceService({
    workspaceRoot,
    remoteUrl: () => pathToFileURL(origin).href,
    shallowDays: 0,
  });
}

beforeEach(async () => {
  origin = await fs.mkdtemp(path.join(os.tmpdir(), "git-origin-"));
  await initRepo(origin);
  await addFile(origin, "src/app.ts", "export const a = 1;\n");
  await commit(origin, "feat: initial");
  await addFile(origin, "src/app.ts", "export const a = 2;\n");
  await commit(origin, "fix: update");

  workspaceRoot = await fs.mkdtemp(path.join(os.tmpdir(), "git-workspace-"));
});

afterEach(async () => {
  await fs.rm(origin, { recursive: true, force: true });
  await fs.rm(workspaceRoot, { recursive: true, force: true });
});

describe("git workspace", () => {
  it("clones a branch, lists commits, reads a diff, and disposes", async () => {
    const workspaceService = service();
    const workspace = await workspaceService.open({
      owner: "owner",
      repo: "repo",
      branch: "master",
      token: null,
    });

    const commits = await workspace.listCommits({});
    expect(commits.length).toBeGreaterThanOrEqual(2);

    const latest = commits[0]!;
    const diff = await workspace.diff({
      sha: latest.sha,
      parentSha: latest.parentSha,
    });

    expect(diff?.filesChanged).toContain("src/app.ts");
    expect(diff?.patch).toContain("+export const a = 2;");

    const files = await workspace.changedFiles({});
    expect(files.has("src/app.ts")).toBe(true);

    await workspace.dispose();
    await expect(fs.stat(workspace.dir)).rejects.toBeDefined();
  });

  it("counts distinct files and skips excluded paths", async () => {
    await addFile(origin, "package-lock.json", "{}\n");
    await addFile(origin, "src/extra.ts", "export const b = 1;\n");
    await commit(origin, "chore: deps and extra");

    const workspace = await service().open({
      owner: "owner",
      repo: "repo",
      branch: "master",
      token: null,
    });

    const files = await workspace.changedFiles({});
    expect(files.has("src/app.ts")).toBe(true);
    expect(files.has("src/extra.ts")).toBe(true);
    expect(files.has("package-lock.json")).toBe(false);

    await workspace.dispose();
  });

  it("sweeps stale workspace directories", async () => {
    const stale = path.join(workspaceRoot, "stale");
    await fs.mkdir(stale, { recursive: true });

    await service().sweep();

    await expect(fs.stat(stale)).rejects.toBeDefined();
  });
});
