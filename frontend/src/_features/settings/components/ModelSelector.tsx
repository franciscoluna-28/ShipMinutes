"use client";

import { useMemo } from "react";
import { Badge } from "@/src/components/ui/badge";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/src/components/ui/combobox";
import type { AIModel } from "@/src/shared/types";

const PROVIDER_LABELS: Record<string, string> = {
  anthropic: "Claude",
  openrouter: "OpenRouter",
  ollama: "Local",
};

type Props = {
  models: AIModel[];
  selected: AIModel | null;
  onSelect: (model: AIModel | null) => void;
  loading: boolean;
  mounted: boolean;
};

export function ModelSelector({
  models,
  selected,
  onSelect,
  loading,
  mounted,
}: Props) {
  const entries = useMemo(
    () =>
      models.map((model) => ({
        key: `${model.provider}:${model.id}`,
        label: `${model.name} · ${PROVIDER_LABELS[model.provider] ?? model.provider}`,
        model,
      })),
    [models],
  );
  const labels = ["Server default", ...entries.map((entry) => entry.label)];
  const byLabel = new Map(entries.map((entry) => [entry.label, entry.model]));
  const selectedKey = selected ? `${selected.provider}:${selected.id}` : null;
  const selectedLabel =
    entries.find((entry) => entry.key === selectedKey)?.label ??
    selected?.name ??
    "Server default";

  return (
    <Combobox
      items={labels}
      value={selectedLabel}
      onValueChange={(label) => {
        if (!label || label === "Server default") {
          onSelect(null);
          return;
        }
        onSelect(byLabel.get(label) ?? null);
      }}
      disabled={loading || !mounted}
    >
      <ComboboxInput
        className="w-full"
        placeholder={loading ? "Loading models…" : "Search models…"}
        showClear={mounted}
      />
      <ComboboxContent>
        <ComboboxEmpty>No models found.</ComboboxEmpty>
        <ComboboxList>
          {(label) => {
            if (label === "Server default") {
              return (
                <ComboboxItem key={label} value={label}>
                  Server default
                </ComboboxItem>
              );
            }

            const model = byLabel.get(label);
            if (!model) return null;

            return (
              <ComboboxItem key={label} value={label}>
                <span className="truncate">{model.name}</span>
                {model.free && (
                  <Badge
                    variant="secondary"
                    className="ml-1 px-1 py-0 text-[10px]"
                  >
                    Free
                  </Badge>
                )}
                <span className="ml-auto text-xs text-muted-foreground">
                  {PROVIDER_LABELS[model.provider] ?? model.provider}
                </span>
              </ComboboxItem>
            );
          }}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
