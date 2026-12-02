import { ChartColumn } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { BlurFadeSection } from "@/components/motion/blur-fade-section";

export default function UsagePage() {
  return (
    <BlurFadeSection index={0}>
      <EmptyState
        icon={ChartColumn}
        title="Usage analytics coming soon"
        description="This page will show document usage, query volume, and indexing activity for your workspace."
      />
    </BlurFadeSection>
  );
}
