import { ProtectedShell } from "@/src/components/global/ProtectedShell";
import { SectionLayout } from "@/src/components/global/SectionLayout";
import { SettingsPage } from "@/src/_features/settings/components/SettingsPage";

export default function SettingsRoutePage() {
  return (
    <ProtectedShell>
      <SectionLayout className="max-w-3xl">
        <SettingsPage />
      </SectionLayout>
    </ProtectedShell>
  );
}
