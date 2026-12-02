import { ChatInterfaceDemo } from "@/components/chat/chat-interface-demo";
import { BlurFadeSection } from "@/components/motion/blur-fade-section";

export default function ChatPage() {
  return (
    <BlurFadeSection index={0}>
      <ChatInterfaceDemo />
    </BlurFadeSection>
  );
}
