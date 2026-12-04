import { SectionLayout } from "@/src/components/global/SectionLayout";
import { ReportsDashboard } from "@/src/_features/reports/components/ReportsDashboard";

export default function DashboardPage() {
  return (
    <SectionLayout className="max-w-5xl">
      <ReportsDashboard />
    </SectionLayout>
  );
}
