import { useCallback, useMemo, useRef, useState } from "react";
import type { ChatMessage, ChatTransport } from "../types";

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `msg_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

export interface UseChatOptions {
  publicKey: string;
  transport: ChatTransport;
  initialMessages?: ChatMessage[];
}

export function useChat({ publicKey, transport, initialMessages = [] }: UseChatOptions) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed || isStreaming) return;

      if (!publicKey) {
        setError("Missing public key. Configure ConvoxProvider or ChatWidget with a public key.");
        return;
      }

      setError(null);
      const userMessage: ChatMessage = {
        id: createId(),
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
        status: "complete",
      };

      const assistantId = createId();
      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
        status: "streaming",
      };

      const requestMessages = [...messages, userMessage];
      setMessages((prev) => [...prev, userMessage, assistantPlaceholder]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        let assembled = "";
        for await (const chunk of transport.stream({
          messages: requestMessages,
          publicKey,
          signal: controller.signal,
        })) {
          if (chunk.type === "token") {
            assembled += chunk.delta;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId ? { ...msg, content: assembled, status: "streaming" } : msg,
              ),
            );
          } else if (chunk.type === "error") {
            throw new Error(chunk.error);
          } else if (chunk.type === "done") {
            const finalContent = chunk.message?.content ?? assembled.trim();
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId
                  ? {
                      ...msg,
                      content: finalContent,
                      status: "complete",
                      createdAt: chunk.message?.createdAt ?? msg.createdAt,
                    }
                  : msg,
              ),
            );
          }
        }

        setMessages((prev) =>
          prev.map((msg) => (msg.id === assistantId && msg.status === "streaming" ? { ...msg, status: "complete" } : msg)),
        );
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        const message = err instanceof Error ? err.message : "Something went wrong while sending the message.";
        setError(message);
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantId
              ? {
                  ...msg,
                  content: msg.content || "Sorry, I couldn't respond right now. Please try again.",
                  status: "error",
                }
              : msg,
          ),
        );
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [isStreaming, publicKey, transport, messages],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return useMemo(
    () => ({ messages, sendMessage, isStreaming, error, clearError, stop }),
    [messages, sendMessage, isStreaming, error, clearError, stop],
  );
}
