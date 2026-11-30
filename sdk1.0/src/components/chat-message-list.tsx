import { useEffect, useRef } from "react";
import { ScrollArea } from "./ui/scroll-area";
import type { ChatMessage } from "../types";
import { ChatMessageBubble } from "./chat-message-bubble";

interface ChatMessageListProps {
  messages: ChatMessage[];
}

export function ChatMessageList({ messages }: ChatMessageListProps) {
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  return (
    <ScrollArea className="flex-1 min-h-0">
      <div className="flex flex-col gap-3 px-4 py-4" role="log" aria-live="polite" aria-relevant="additions">
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <div className="mb-2 text-sm font-medium text-foreground">Start a conversation</div>
            <p className="max-w-[240px] text-xs text-muted-foreground">
              Send a message to see the Convox chat experience in action.
            </p>
          </div>
        ) : (
          messages.map((message) => <ChatMessageBubble key={message.id} message={message} />)
        )}
        <div ref={endRef} />
      </div>
    </ScrollArea>
  );
}
