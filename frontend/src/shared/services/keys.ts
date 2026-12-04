export const queryKeys = {
  projects: {
    all: ["projects"] as const,
    list: ["projects", "list"] as const,
  },
  githubRepos: {
    all: ["github-repos"] as const,
    list: (page: number) => ["github-repos", "list", page] as const,
  },
  githubStatus: {
    all: ["github-status"] as const,
  },
  models: {
    all: ["models"] as const,
    list: ["models", "list"] as const,
  },
  branches: {
    all: ["branches"] as const,
    list: (owner: string, repo: string, provider?: string) =>
      ["branches", "list", owner, repo, provider] as const,
  },
  reports: {
    all: ["reports"] as const,
    list: ["reports", "list"] as const,
    detail: (id: string) => ["reports", "detail", id] as const,
  },
  reportSchedules: {
    all: ["report-schedules"] as const,
    list: ["report-schedules", "list"] as const,
  },
};
