import { ProtectedShell } from "@/src/components/global/ProtectedShell";
import { SectionLayout } from "@/src/components/global/SectionLayout";
import { ReportsDashboard } from "@/src/_features/reports/components/ReportsDashboard";

export default function DashboardPage() {
  return (
    <ProtectedShell>
      <SectionLayout className="max-w-5xl">
        <ReportsDashboard />
      </SectionLayout>
    </ProtectedShell>
  );
}
