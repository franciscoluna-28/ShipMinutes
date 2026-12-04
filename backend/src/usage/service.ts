import { createUsageStore, usageStore } from "@/usage/store";
import { startOfUtcDay } from "@/usage/time";

type UsageServiceDeps = {
  store: ReturnType<typeof createUsageStore>;
  now: () => Date;
};

export function createUsageService(overrides: Partial<UsageServiceDeps> = {}) {
  const deps: UsageServiceDeps = {
    store: usageStore,
    now: () => new Date(),
    ...overrides,
  };

  return {
    record: deps.store.record,
    attachReport: deps.store.attachReport,
    list: deps.store.list,

    tokensToday(projectId: string): Promise<number> {
      return deps.store.tokensSince(projectId, startOfUtcDay(deps.now()));
    },
  };
}

export const usageService = createUsageService();
