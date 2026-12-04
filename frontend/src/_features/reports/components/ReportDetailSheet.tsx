"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/src/components/ui/sheet";
import { Skeleton } from "@/src/components/ui/skeleton";
import { MessageResponse } from "@/src/components/ai-elements/MessageResponse";
import { SourceCommits } from "@/src/_features/reports/components/SourceCommits";
import { useReport } from "@/src/_features/reports/services/reports-api";
import { formatPeriodDate } from "@/src/_features/reports/lib/time";
import { errorMessage } from "@/src/shared/api/client";

type Props = {
  reportId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ReportDetailSheet({ reportId, open, onOpenChange }: Props) {
  const { report, isLoading, error } = useReport(open ? reportId : null);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        tabIndex={-1}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
        className="flex flex-col gap-0 p-0 outline-none data-[side=right]:w-full data-[side=right]:sm:max-w-2xl"
      >
        <SheetHeader className="shrink-0 border-b px-6 py-4 pr-12">
          <SheetTitle className="text-base font-semibold">
            {report
              ? `${report.providerOwner}/${report.repositoryName}`
              : "Report"}
          </SheetTitle>
          <SheetDescription>
            {report
              ? `${report.branch} · ${formatPeriodDate(report.periodStart, report.periodEnd)}`
              : "The latest digest."}
          </SheetDescription>
        </SheetHeader>

        {isLoading && (
          <div className="space-y-3 px-6 py-6">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}

        {error && (
          <p className="px-6 py-6 text-sm text-destructive">
            {errorMessage(error, "Failed to load report")}
          </p>
        )}

        {report && (
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
            <p className="mb-3 text-xs text-muted-foreground">
              Scanned {report.commitsScanned} commits · {report.filesTouched}{" "}
              files · {report.commitsIncluded} reviewable
            </p>
            <MessageResponse>{report.summary}</MessageResponse>
            <div className="mt-3">
              <SourceCommits commits={report.sourceCommits} />
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
