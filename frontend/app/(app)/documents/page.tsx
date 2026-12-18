import { Files } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { BlurFadeSection } from "@/components/motion/blur-fade-section";

export default function DocumentsPage() {
  return (
    <BlurFadeSection index={0}>
      <EmptyState
        icon={Files}
        title="Documents coming soon"
        description="Upload and manage documents for your knowledge base here. This feature is on the way."
      />
    </BlurFadeSection>
  );
}
