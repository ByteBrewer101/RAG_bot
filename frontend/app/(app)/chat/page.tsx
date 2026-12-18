import { MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { BlurFadeSection } from "@/components/motion/blur-fade-section";

export default function ChatPage() {
  return (
    <BlurFadeSection index={0}>
      <EmptyState
        icon={MessageSquare}
        title="Chat coming soon"
        description="Ask questions across your documents and get answers with source citations. This feature is on the way."
      />
    </BlurFadeSection>
  );
}
