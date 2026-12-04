export type Project = {
  id: string;
  owner: string;
  repo: string;
  defaultBranch: string;
  createdAt: string;
  updatedAt: string;
};

export type GithubRepo = {
  id: number;
  owner: string;
  name: string;
  fullName: string;
  defaultBranch: string;
  private: boolean;
  description: string | null;
  htmlUrl: string;
  updatedAt: string | null;
};

export type Branch = {
  name: string;
  sha: string;
};

export type AIModel = {
  id: string;
  name: string;
  free?: boolean;
  description?: string;
  provider: string;
};

export type GitProviderRepositoryItem = {
  id: string;
  name: string;
  full_name: string;
  owner: { login: string };
  default_branch: string;
  private: boolean;
  description: string | null;
  provider: "github";
};

export type ReportSectionKey = "shipped" | "fixed" | "infra" | "watch";

export type ReportItem = {
  text: string;
  commitShas: string[];
};

export type ReportSection = {
  key: ReportSectionKey;
  title: string;
  items: ReportItem[];
};

export type ReportContent = {
  summary: string;
  sections: ReportSection[];
};

export type SourceCommit = {
  sha: string;
  author: string | null;
  committedAt: string;
  message: string;
  url: string | null;
  filesChanged: string[];
  additions: number;
  deletions: number;
};

export type Report = {
  id: string;
  projectId: string;
  scheduleId: string | null;
  owner: string;
  repo: string;
  branch: string;
  periodStart: string;
  periodEnd: string;
  content: ReportContent;
  sourceCommits: SourceCommit[];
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

export type ReportCadence = "daily" | "weekly";

export type Schedule = {
  id: string;
  projectId: string;
  owner: string;
  repo: string;
  branch: string;
  cadence: ReportCadence;
  dayOfWeek: number;
  hourLocal: number;
  timezone: string;
  enabled: boolean;
  gateway: string | null;
  model: string | null;
  nextRunAt: string;
  running: boolean;
  lastSuccessAt: string | null;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateScheduleInput = {
  projectId: string;
  branch: string;
  cadence?: ReportCadence;
  dayOfWeek?: number;
  hourLocal?: number;
  timezone?: string;
  enabled?: boolean;
  gateway?: string | null;
  model?: string | null;
};

export type UpdateScheduleInput = {
  cadence?: ReportCadence;
  dayOfWeek?: number;
  hourLocal?: number;
  timezone?: string;
  enabled?: boolean;
  gateway?: string | null;
  model?: string | null;
};

export type UsageToday = {
  tokens: number;
  budget: number;
};

export type UsageEvent = {
  id: string;
  projectId: string | null;
  scheduleId: string | null;
  reportId: string | null;
  stage: string;
  gateway: string;
  model: string;
  inputTokens: number | null;
  outputTokens: number | null;
  estimatedCostUsd: string | null;
  createdAt: string;
};
