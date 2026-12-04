"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { useAddRepository } from "@/src/_features/git-providers/hooks/useAddRepository";
import { RepositoryUrlInput } from "@/src/_features/repositories/components/RepositoryUrlInput";
import { RepositoryList } from "@/src/_features/repositories/components/RepositoryList";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProjectSelected: (projectId: string) => void;
};

export function AddRepositoryDialog({
  open,
  onOpenChange,
  onProjectSelected,
}: Props) {
  const {
    value,
    onValueChange,
    error,
    connecting,
    repositories,
    isFetching,
    feedError,
    existingProjectIds,
    connectByRepo,
    connectByUrl,
  } = useAddRepository(onProjectSelected);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Connect a repository</DialogTitle>
          <DialogDescription>
            Pick from your GitHub repositories or paste a URL.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <RepositoryUrlInput
            value={value}
            onValueChange={onValueChange}
            onConnect={connectByUrl}
            connecting={connecting}
            error={error}
            placeholder="Paste a GitHub URL or owner/repo"
          />

          {feedError && (
            <p className="text-xs text-muted-foreground">
              Could not load repositories. Set `GITHUB_TOKEN` on the server, or
              paste a repository above.
            </p>
          )}

          <div className="text-xs text-muted-foreground">
            Or select from your repositories:
          </div>

          <RepositoryList
            repositories={repositories}
            isLoading={isFetching}
            existingProjectIds={existingProjectIds}
            connecting={connecting}
            onSelect={connectByRepo}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
