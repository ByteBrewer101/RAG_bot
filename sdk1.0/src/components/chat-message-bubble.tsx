import { motion, useReducedMotion } from "framer-motion";
import { MessageSquare, User } from "lucide-react";
import { cn } from "../lib/cn";
import type { ChatMessage } from "../types";
import { TypingIndicator } from "./typing-indicator";

interface ChatMessageBubbleProps {
  message: ChatMessage;
}

export function ChatMessageBubble({ message }: ChatMessageBubbleProps) {
  const reduceMotion = useReducedMotion();
  const isUser = message.role === "user";
  const isStreaming = message.status === "streaming";
  const isEmptyStreaming = isStreaming && !message.content;

  return (
    <motion.div
      layout={reduceMotion ? false : "position"}
      initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className={cn("flex w-full gap-2", isUser ? "justify-end" : "justify-start")}
    >
      {!isUser && (
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground ring-1 ring-border">
          <MessageSquare className="size-3.5" />
        </div>
      )}
      <div
        className={cn(
          "max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm",
          isUser
            ? "rounded-br-md bg-primary text-primary-foreground"
            : "rounded-bl-md border bg-card text-card-foreground",
          message.status === "error" && "border-destructive/30 bg-destructive/5 text-foreground",
        )}
      >
        {isEmptyStreaming ? (
          <TypingIndicator />
        ) : (
          <div className="whitespace-pre-wrap break-words [word-break:break-word]">
            {message.content}
            {isStreaming && (
              <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-[2px] animate-pulse rounded-full bg-current/70" />
            )}
          </div>
        )}
      </div>
      {isUser && (
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground ring-1 ring-border">
          <User className="size-3.5" />
        </div>
      )}
    </motion.div>
  );
}
