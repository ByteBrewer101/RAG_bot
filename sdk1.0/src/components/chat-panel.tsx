import { motion, useReducedMotion } from "framer-motion";
import { AlertCircle } from "lucide-react";
import { cn } from "../lib/cn";
import type { ChatMessage } from "../types";
import { ChatComposer } from "./chat-composer";
import { ChatHeader } from "./chat-header";
import { ChatMessageList } from "./chat-message-list";

interface ChatPanelProps {
  title: string;
  subtitle?: string;
  placeholder?: string;
  messages: ChatMessage[];
  onSend: (message: string) => void | Promise<void>;
  onClose: () => void;
  isStreaming: boolean;
  error?: string | null;
  className?: string;
}

export function ChatPanel({
  title,
  subtitle,
  placeholder,
  messages,
  onSend,
  onClose,
  isStreaming,
  error,
  className,
}: ChatPanelProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      id="convox-chat-panel"
      role="dialog"
      aria-label={title}
      aria-modal="false"
      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 320, damping: 28, mass: 0.9 }}
      className={cn(
        "flex h-[min(32rem,calc(100vh-7.5rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border bg-background shadow-convox",
        className,
      )}
    >
      <ChatHeader title={title} subtitle={subtitle} onClose={onClose} />
      <ChatMessageList messages={messages} />
      {error && (
        <div className="mx-3 mb-2 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <ChatComposer onSend={onSend} disabled={isStreaming} placeholder={placeholder} />
    </motion.div>
  );
}
