import { FileText } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { BlurFadeSection } from "@/components/motion/blur-fade-section";

export default function DocumentDetailPage() {
  return (
    <BlurFadeSection index={0}>
      <EmptyState
        icon={FileText}
        title="Document details coming soon"
        description="Document previews, chunks, and ingestion details will be available here in a future update."
      />
    </BlurFadeSection>
  );
}
