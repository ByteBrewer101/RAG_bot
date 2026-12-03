import type { ReactNode } from "react";

export type ChatRole = "user" | "assistant" | "system";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  status?: "pending" | "streaming" | "complete" | "error";
}

export interface ChatRequest {
  messages: ChatMessage[];
  publicKey: string;
  signal?: AbortSignal;
}

export interface ChatResponse {
  message: ChatMessage;
}

export type ChatChunk =
  | { type: "token"; delta: string }
  | { type: "done"; message?: ChatMessage }
  | { type: "error"; error: string };

export interface ChatTransport {
  send(request: ChatRequest): Promise<ChatResponse>;
  stream(request: ChatRequest): AsyncIterable<ChatChunk>;
}

export type ConvoxTheme = "light" | "dark";

export interface ConvoxContextValue {
  publicKey: string;
  transport: ChatTransport;
  title: string;
  subtitle?: string;
  placeholder: string;
  initialMessages: ChatMessage[];
  theme: ConvoxTheme;
}

export interface ConvoxProviderProps {
  children: ReactNode;
  publicKey?: string;
  apiUrl?: string;
  transport?: ChatTransport;
  title?: string;
  subtitle?: string;
  placeholder?: string;
  initialMessages?: ChatMessage[];
  theme?: ConvoxTheme;
}

export interface ChatWidgetProps {
  publicKey?: string;
  apiUrl?: string;
  transport?: ChatTransport;
  title?: string;
  subtitle?: string;
  placeholder?: string;
  initialMessages?: ChatMessage[];
  className?: string;
  defaultOpen?: boolean;
  theme?: ConvoxTheme;
}
