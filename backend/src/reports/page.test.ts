import { describe, expect, it } from "vitest";
import { renderNotFoundPage, renderReportPage } from "@/reports/page";
import type { ReportDTO } from "@/reports/service";

const REPORT: ReportDTO = {
  id: "r1",
  projectId: "p1",
  scheduleId: null,
  owner: "owner",
  repo: "repo",
  branch: "main",
  periodStart: "2026-03-01T00:00:00.000Z",
  periodEnd: "2026-03-02T00:00:00.000Z",
  content: {
    summary: "A small week.",
    sections: [
      {
        key: "shipped",
        title: "Shipped",
        items: [{ text: "Added <script>alert(1)</script>", commitShas: [] }],
      },
    ],
  },
  sourceCommits: [
    {
      sha: "a".repeat(40),
      author: "dev",
      committedAt: "2026-03-01T00:00:00.000Z",
      message: "fix <b>exports</b>",
      url: "https://github.com/owner/repo/commit/aaaa",
      filesChanged: ["src/app.ts"],
      additions: 1,
      deletions: 1,
    },
  ],
  gateway: "openrouter",
  model: "openai/gpt-oss-20b:free",
  inputTokens: 10,
  outputTokens: 5,
  estimatedCostUsd: "0",
  promptVersion: "1",
  evidenceChars: 100,
  commitsScanned: 2,
  filesTouched: 3,
  commitsIncluded: 1,
  createdAt: "2026-03-02T01:00:00.000Z",
};

describe("report page", () => {
  it("renders the digest and escapes untrusted text", () => {
    const html = renderReportPage(REPORT);

    expect(html).toContain("owner/repo");
    expect(html).toContain("A small week.");
    expect(html).toContain("Shipped");
    expect(html).toContain("Source commits (1)");
    expect(html).toContain("Added &lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("fix &lt;b&gt;exports&lt;/b&gt;");
    expect(html).not.toContain("<script>alert");
  });

  it("renders a not-found page", () => {
    expect(renderNotFoundPage()).toContain("Report not found");
  });
});
