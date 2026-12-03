import { createContext, useMemo } from "react";
import { missingApiUrlMessage, missingPublicKeyMessage, resolveApiUrl, resolvePublicKey } from "../lib/env";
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
  apiUrl,
  transport,
  title = "Convox",
  subtitle = "How can we help?",
  placeholder = "Type your message...",
  initialMessages = DEFAULT_INITIAL_MESSAGES,
  theme = "light",
}: ConvoxProviderProps) {
  const resolvedKey = resolvePublicKey(publicKey);
  const resolvedApiUrl = resolveApiUrl(apiUrl);

  const value = useMemo<ConvoxContextValue>(() => {
    return {
      publicKey: resolvedKey ?? "",
      transport: transport ?? createDefaultTransport({ apiUrl: resolvedApiUrl }),
      title,
      subtitle,
      placeholder,
      initialMessages,
      theme,
    };
  }, [resolvedKey, resolvedApiUrl, transport, title, subtitle, placeholder, initialMessages, theme]);

  if (!resolvedKey) {
    // Keep rendering children; widget will show a clear configuration state.
    // This avoids hard-crashing host apps during setup.
    console.warn(missingPublicKeyMessage());
  }
  if (!transport && !resolvedApiUrl) {
    console.warn(missingApiUrlMessage());
  }

  return <ConvoxContext.Provider value={value}>{children}</ConvoxContext.Provider>;
}
