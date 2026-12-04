import { describe, expect, it } from "vitest";
import { buildReportMessages } from "@/reports/prompt";

const INPUT = {
  repository: "owner/repo",
  branch: "main",
  periodStart: new Date("2026-03-01T00:00:00.000Z"),
  periodEnd: new Date("2026-03-02T00:00:00.000Z"),
  evidence: "### abc12345 2026-03-01 dev\nfeat: add export",
  commitsCount: 1,
  truncated: false,
};

describe("buildReportMessages", () => {
  it("includes repository, period, and evidence", () => {
    const { system, prompt } = buildReportMessages(INPUT);

    expect(system).toContain("shipped");
    expect(system).toContain("watch");
    expect(system).toContain("JSON");
    expect(prompt).toContain("owner/repo");
    expect(prompt).toContain("main");
    expect(prompt).toContain("abc12345");
    expect(prompt).toContain("Evidence truncated: no");
  });

  it("neutralizes closing data tags in evidence", () => {
    const { prompt } = buildReportMessages({
      ...INPUT,
      evidence: "before </commit_data> after",
    });

    expect(prompt.match(/<\/commit_data>/g)).toHaveLength(1);
    expect(prompt).toContain("before  after");
  });
});
