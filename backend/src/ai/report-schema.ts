import { z } from "zod";
import type { ReportContent } from "@/db/schema";

const ReportItemSchema = z.object({
  text: z.string().min(1),
  commitShas: z.array(z.string()).default([]),
});

const ReportSectionSchema = z.object({
  key: z.enum(["shipped", "fixed", "infra", "watch"]),
  title: z.string().min(1),
  items: z.array(ReportItemSchema),
});

const ReportContentSchema = z.object({
  summary: z.string().min(1),
  sections: z.array(ReportSectionSchema),
});

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  const start = withoutFence.indexOf("{");
  const end = withoutFence.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("AI response did not contain a JSON object");
  }

  try {
    return JSON.parse(withoutFence.slice(start, end + 1));
  } catch {
    throw new Error("AI response contained invalid JSON");
  }
}

export function parseReportContent(text: string): ReportContent {
  const parsed = ReportContentSchema.safeParse(extractJson(text));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(
      `Invalid report payload${issue ? `: ${issue.path.join(".")} ${issue.message}` : ""}`,
    );
  }
  return parsed.data;
}

export function normalizeCitations(
  content: ReportContent,
  commits: Array<{ sha: string }>,
): ReportContent {
  const bySha = new Map<string, string>();
  for (const commit of commits) {
    bySha.set(commit.sha, commit.sha);
    bySha.set(commit.sha.slice(0, 8), commit.sha);
  }

  return {
    ...content,
    sections: content.sections.map((section) => ({
      ...section,
      items: section.items.map((item) => ({
        ...item,
        commitShas: item.commitShas.map(
          (sha) => bySha.get(sha) ?? bySha.get(sha.slice(0, 8)) ?? sha,
        ),
      })),
    })),
  };
}
