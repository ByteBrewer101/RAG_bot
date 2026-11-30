import { createContext, useMemo } from "react";
import { resolvePublicKey, missingPublicKeyMessage } from "../lib/env";
import { createDefaultTransport } from "../lib/transport";
import type { ChatMessage, ConvoxContextValue, ConvoxProviderProps } from "../types";

export const ConvoxContext = createContext<ConvoxContextValue | null>(null);

export const DEFAULT_INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "welcome-1",
    role: "assistant",
    content: "Hi there. How can we help you today?",
    createdAt: new Date("2026-01-01T00:00:00.000Z").toISOString(),
    status: "complete",
  },
];

export function ConvoxProvider({
  children,
  publicKey,
  transport,
  title = "Convox",
  subtitle = "How can we help?",
  placeholder = "Type your message...",
  initialMessages = DEFAULT_INITIAL_MESSAGES,
  theme = "light",
}: ConvoxProviderProps) {
  const resolvedKey = resolvePublicKey(publicKey);

  const value = useMemo<ConvoxContextValue>(() => {
    return {
      publicKey: resolvedKey ?? "",
      transport: transport ?? createDefaultTransport(),
      title,
      subtitle,
      placeholder,
      initialMessages,
      theme,
    };
  }, [resolvedKey, transport, title, subtitle, placeholder, initialMessages, theme]);

  if (!resolvedKey) {
    // Keep rendering children; widget will show a clear configuration state.
    // This avoids hard-crashing host apps during setup.
    console.warn(missingPublicKeyMessage());
  }

  return <ConvoxContext.Provider value={value}>{children}</ConvoxContext.Provider>;
}
