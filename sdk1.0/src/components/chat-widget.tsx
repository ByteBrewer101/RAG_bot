import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { cn } from "../lib/cn";
import { useChat } from "../hooks/use-chat";
import { useOptionalConvox } from "../hooks/use-convox";
import type { ChatWidgetProps } from "../types";
import { ConvoxProvider, DEFAULT_INITIAL_MESSAGES } from "./convox-provider";
import { ChatPanel } from "./chat-panel";
import { LauncherButton } from "./launcher-button";

function ChatWidgetInner({
  className,
  defaultOpen = false,
}: Pick<ChatWidgetProps, "className" | "defaultOpen">) {
  const config = useOptionalConvox();
  const [open, setOpen] = useState(defaultOpen);

  if (!config) {
    throw new Error("ChatWidgetInner requires Convox context.");
  }

  const { messages, sendMessage, isStreaming, error } = useChat({
    publicKey: config.publicKey,
    transport: config.transport,
    initialMessages: config.initialMessages,
  });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div
      className={cn("convox-sdk convox-widget-root", config.theme === "dark" && "convox-dark", className)}
      data-theme={config.theme}
    >
      <AnimatePresence>
        {open && (
          <ChatPanel
            title={config.title}
            subtitle={config.subtitle}
            placeholder={config.placeholder}
            messages={messages}
            onSend={sendMessage}
            onClose={() => setOpen(false)}
            isStreaming={isStreaming}
            error={error}
          />
        )}
      </AnimatePresence>
      <LauncherButton open={open} onClick={() => setOpen((v) => !v)} />
    </div>
  );
}

export function ChatWidget({
  publicKey,
  apiUrl,
  transport,
  title,
  subtitle,
  placeholder,
  initialMessages = DEFAULT_INITIAL_MESSAGES,
  className,
  defaultOpen,
  theme,
}: ChatWidgetProps) {
  const existing = useOptionalConvox();

  if (existing) {
    return <ChatWidgetInner className={className} defaultOpen={defaultOpen} />;
  }

  return (
    <ConvoxProvider
      publicKey={publicKey}
      apiUrl={apiUrl}
      transport={transport}
      title={title}
      subtitle={subtitle}
      placeholder={placeholder}
      initialMessages={initialMessages}
      theme={theme}
    >
      <ChatWidgetInner className={className} defaultOpen={defaultOpen} />
    </ConvoxProvider>
  );
}
