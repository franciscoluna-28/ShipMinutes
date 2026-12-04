"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Bot, ExternalLink } from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Label } from "@/src/components/ui/label";
import { useGithubStatus } from "@/src/_features/git-providers/services/git-providers-api";
import { GitProviderIcon } from "@/src/_features/git-providers/components/GitProviderIcon";
import {
  useReportSchedules,
  useSetAllScheduleModels,
} from "@/src/_features/reports/services/reports-api";
import { ModelSelector } from "@/src/_features/settings/components/ModelSelector";
import { useModels } from "@/src/shared/services/ai-models";
import { GITHUB_PAT_URL, GITHUB_TOKEN_SCOPES } from "@/src/shared/constants";
import type { AIModel } from "@/src/shared/types";
import { useModelStore } from "@/src/store/ai-model";

export function SettingsPage() {
  const { status: githubStatus, isLoading: githubStatusLoading } =
    useGithubStatus();
  const { schedules } = useReportSchedules();
  const setAllModels = useSetAllScheduleModels();
  const { models, isLoading: modelsLoading } = useModels();
  const preferredGateway = useModelStore((state) => state.gateway);
  const preferredModel = useModelStore((state) => state.model);
  const setPreference = useModelStore((state) => state.setPreference);

  const selectedModel = useMemo(
    () =>
      models.find(
        (model) =>
          model.provider === preferredGateway && model.id === preferredModel,
      ) ?? null,
    [models, preferredGateway, preferredModel],
  );
  const [modelDraft, setModelDraft] = useState<AIModel | null>(selectedModel);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  useEffect(() => {
    setModelDraft(selectedModel);
  }, [selectedModel]);

  const saveModel = async () => {
    const gateway = modelDraft?.provider ?? null;
    const model = modelDraft?.id ?? null;
    setPreference(gateway, model);
    await setAllModels.mutateAsync({
      schedules: schedules.map((schedule) => ({ id: schedule.id })),
      gateway,
      model,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Connections and model.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <GitProviderIcon provider="github" className="size-4" />
            GitHub
          </CardTitle>
          <CardDescription>
            ShipMinutes reads repositories with a personal access token stored
            on the server.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={GITHUB_PAT_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 underline-offset-2 hover:underline"
            >
              Create a GitHub token
              <ExternalLink className="size-3.5" />
            </a>
            <span className="text-xs">
              Use a token with <code>{GITHUB_TOKEN_SCOPES}</code> scopes.
            </span>
          </div>

          <div className="flex items-center gap-2">
            {githubStatusLoading ? (
              <Badge variant="outline">Checking…</Badge>
            ) : githubStatus?.configured ? (
              <Badge variant="secondary">
                {githubStatus.login
                  ? `Connected as @${githubStatus.login}`
                  : "Token configured"}
              </Badge>
            ) : (
              <Badge variant="outline">Not configured</Badge>
            )}
          </div>

          <div className="space-y-2">
            <p>
              Copy the token into <code>backend/.env</code> and restart the
              backend:
            </p>
            <pre className="rounded-md border bg-muted/50 p-3 font-mono text-xs text-foreground">
              GITHUB_TOKEN=ghp_...
            </pre>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bot className="size-4" />
            AI
          </CardTitle>
          <CardDescription>
            Set the model used to generate your reports.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            Pick a provider and model. Server default uses{" "}
            <code>AI_GATEWAY</code> / <code>AI_MODEL</code>.
          </p>
          <p>
            Reports are generated with one bounded evidence block, so repository
            size does not change the input size.
          </p>

          <div className="space-y-2 pt-2">
            <Label>Model</Label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <ModelSelector
                  models={models}
                  selected={modelDraft}
                  onSelect={setModelDraft}
                  loading={modelsLoading}
                  mounted={mounted}
                />
              </div>
              <Button
                type="button"
                onClick={() => void saveModel()}
                disabled={setAllModels.isPending}
              >
                {setAllModels.isPending ? "Saving…" : "Save"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Applies to all schedules and new ones.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
