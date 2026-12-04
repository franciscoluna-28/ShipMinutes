import { describe, expect, it } from "vitest";
import { normalizeCitations, parseReportContent } from "@/ai/report-schema";

const VALID = {
  summary: "A small week.",
  sections: [
    {
      key: "shipped",
      title: "Shipped",
      items: [{ text: "Added the export button.", commitShas: ["abc12345"] }],
    },
  ],
};

describe("report payload parsing", () => {
  it("parses direct JSON", () => {
    expect(parseReportContent(JSON.stringify(VALID))).toEqual(VALID);
  });

  it("parses fenced JSON", () => {
    expect(
      parseReportContent("```json\n" + JSON.stringify(VALID) + "\n```"),
    ).toEqual(VALID);
  });

  it("parses JSON surrounded by prose", () => {
    expect(
      parseReportContent(`Here is the report:\n${JSON.stringify(VALID)}\nDone.`),
    ).toEqual(VALID);
  });

  it("rejects malformed payloads", () => {
    expect(() => parseReportContent("no json here")).toThrow(
      "did not contain a JSON object",
    );
    expect(() =>
      parseReportContent(JSON.stringify({ summary: "missing sections" })),
    ).toThrow("Invalid report payload");
  });

  it("normalizes short commit SHAs to full snapshots", () => {
    const content = parseReportContent(JSON.stringify(VALID));
    const full = "abc12345def6789012345678901234567890abcd";

    const normalized = normalizeCitations(content, [{ sha: full }]);

    expect(normalized.sections[0]?.items[0]?.commitShas).toEqual([full]);
  });

  it("leaves unknown citations untouched", () => {
    const content = parseReportContent(JSON.stringify(VALID));
    const normalized = normalizeCitations(content, [
      { sha: "ffffffffffffffffffffffffffffffffffffffff" },
    ]);

    expect(normalized.sections[0]?.items[0]?.commitShas).toEqual(["abc12345"]);
  });
});
