import { Badge } from "@/src/components/ui/badge";
import { IS_SAMPLE_MODE } from "@/src/shared/constants";

export function SampleBanner() {
  if (!IS_SAMPLE_MODE) return null;

  return (
    <div className="flex shrink-0 items-center justify-center gap-2 border-b bg-muted/50 px-4 py-2 text-xs text-muted-foreground">
      <Badge variant="secondary">Sample data</Badge>
      <span>Reports are preloaded; cloning and AI generation are disabled.</span>
    </div>
  );
}
