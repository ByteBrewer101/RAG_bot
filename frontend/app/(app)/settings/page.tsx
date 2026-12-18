import { Settings } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { BlurFadeSection } from "@/components/motion/blur-fade-section";

export default function SettingsPage() {
  return (
    <BlurFadeSection index={0}>
      <EmptyState
        icon={Settings}
        title="Settings coming soon"
        description="Workspace settings and configuration options will be available here in a future update."
      />
    </BlurFadeSection>
  );
}
