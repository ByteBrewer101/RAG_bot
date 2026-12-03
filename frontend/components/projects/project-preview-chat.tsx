"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bot, FileSearch, SendHorizontal, Sparkles, User } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ApiError, getApiErrorMessage } from "@/lib/api/client";
import { queriesApi } from "@/lib/api/queries";
import type { Project } from "@/types/project";

type PreviewMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  isStreaming?: boolean;
  error?: string | null;
};

type ProjectPreviewChatProps = {
  project: Pick<Project, "id" | "name" | "llm_provider" | "llm_model" | "embedding_model">;
};

const SUGGESTED_PROMPTS = [
  "What does this project know about?",
  "Summarize the key documents in this project",
  "What can you help me with based on uploaded documents?",
];

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `m_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function formatNow() {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function MessageBubble({ message }: { message: PreviewMessage }) {
  const reduceMotion = useReducedMotion();
  const isUser = message.role === "user";

  return (
    <motion.div
      layout={reduceMotion ? false : "position"}
      initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className={cn("flex gap-3", isUser ? "justify-end" : "justify-start")}
    >
      {!isUser ? (
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#d0d38f]/25 bg-[#f6ca83]/10 text-[#f6ca83] shadow-sm light:text-[#8a6524]">
          <Bot className="h-4 w-4" />
        </div>
      ) : null}

      <div
        className={cn(
          "max-w-[85%] rounded-2xl border px-4 py-3 text-sm shadow-sm sm:max-w-[75%]",
          isUser
            ? "rounded-br-md border-primary/30 bg-primary text-primary-foreground"
            : "rounded-bl-md border-border/60 bg-background/65 text-foreground backdrop-blur-sm",
          message.error && !isUser ? "border-destructive/40" : "",
        )}
      >
        {message.content ? (
          <p className="whitespace-pre-wrap leading-relaxed [word-break:break-word]">{message.content}</p>
        ) : message.isStreaming ? (
          <p className="text-muted-foreground">Thinking...</p>
        ) : (
          <p className="text-muted-foreground">No response received.</p>
        )}

        {message.error ? <p className="mt-2 text-xs text-destructive">{message.error}</p> : null}
        <p className={cn("mt-2 text-[11px]", isUser ? "opacity-75" : "text-muted-foreground")}>{message.createdAt}</p>
      </div>

      {isUser ? (
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background/70 text-muted-foreground shadow-sm">
          <User className="h-4 w-4" />
        </div>
      ) : null}
    </motion.div>
  );
}

function TypingIndicator() {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="flex gap-3"
    >
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#d0d38f]/25 bg-[#f6ca83]/10 text-[#f6ca83] shadow-sm light:text-[#8a6524]">
        <Bot className="h-4 w-4" />
      </div>
      <div className="rounded-2xl rounded-bl-md border border-border/60 bg-background/65 px-4 py-3 shadow-sm backdrop-blur-sm">
        <div className="flex items-center gap-1.5" aria-label="Assistant is typing">
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/70 [animation-delay:0ms]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/70 [animation-delay:140ms]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/70 [animation-delay:280ms]" />
        </div>
      </div>
    </motion.div>
  );
}

export function ProjectPreviewChat({ project }: ProjectPreviewChatProps) {
  const reduceMotion = useReducedMotion();
  const [messages, setMessages] = React.useState<PreviewMessage[]>([
    {
      id: "preview-welcome",
      role: "assistant",
      content: `Welcome to the ${project.name} preview. Ask a question to chat with this project's knowledge base using its configured model.`,
      createdAt: "Now",
    },
  ]);
  const [input, setInput] = React.useState("");
  const [isResponding, setIsResponding] = React.useState(false);
  const endRef = React.useRef<HTMLDivElement>(null);
  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "end" });
  }, [messages, isResponding, reduceMotion]);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isResponding) return;

    const userMessage: PreviewMessage = {
      id: createId(),
      role: "user",
      content: trimmed,
      createdAt: formatNow(),
    };
    const assistantId = createId();
    const assistantMessage: PreviewMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      createdAt: formatNow(),
      isStreaming: true,
      error: null,
    };

    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setInput("");
    setIsResponding(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await queriesApi.streamRag(
        {
          query: trimmed,
          project_id: project.id,
          max_chunks: 5,
          score_threshold: 0.3,
          temperature: 0.7,
          max_tokens: 1000,
          include_sources: false,
        },
        {
          onToken: (delta) => {
            setMessages((prev) =>
              prev.map((msg) => (msg.id === assistantId ? { ...msg, content: msg.content + delta } : msg)),
            );
          },
          onDone: () => {
            setMessages((prev) =>
              prev.map((msg) => (msg.id === assistantId ? { ...msg, isStreaming: false } : msg)),
            );
          },
          onError: (message) => {
            setMessages((prev) =>
              prev.map((msg) => (msg.id === assistantId ? { ...msg, isStreaming: false, error: message } : msg)),
            );
          },
        },
        controller.signal,
      );
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        const message = getApiErrorMessage(error, "Failed to get response.");
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantId
              ? { ...msg, isStreaming: false, error: msg.error || message }
              : msg,
          ),
        );
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setIsResponding(false);
      setMessages((prev) =>
        prev.map((msg) => (msg.id === assistantId && msg.isStreaming ? { ...msg, isStreaming: false } : msg)),
      );
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendMessage(input);
  }

  const lastAssistantIsStreaming = messages.some((m) => m.role === "assistant" && m.isStreaming && !m.content);

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
      >
        <Card className="flex h-[calc(100dvh-10rem)] min-h-[560px] flex-col overflow-hidden border-border/60 bg-card/45 shadow-lg shadow-black/5 backdrop-blur-sm sm:h-[calc(100dvh-11rem)] lg:h-[calc(100dvh-7.5rem)]">
          <CardHeader className="shrink-0 border-b border-border/60 pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-lg">Project chat preview</CardTitle>
                </div>
                <p className="text-sm text-muted-foreground">
                  Test RAG chat for <span className="font-medium text-foreground">{project.name}</span> using its configured model.
                </p>
              </div>
              <div className="rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs text-muted-foreground shadow-sm">
                <span className="font-medium text-foreground">Scope:</span> Current project
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex min-h-0 flex-1 flex-col p-0">
            <div
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5"
              aria-live="polite"
              role="log"
              aria-relevant="additions"
            >
              <div className="flex min-h-full flex-col gap-4">
                {messages.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                    <Sparkles className="mb-3 h-8 w-8 text-[#f6ca83] light:text-[#8a6524]" />
                    <p className="font-medium text-foreground">Preview your project chat</p>
                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                      Ask a question to see streaming RAG responses from this project.
                    </p>
                  </div>
                ) : (
                  messages.map((message) => <MessageBubble key={message.id} message={message} />)
                )}
                <AnimatePresence initial={false}>{lastAssistantIsStreaming ? <TypingIndicator /> : null}</AnimatePresence>
                <div ref={endRef} />
              </div>
            </div>

            <form onSubmit={onSubmit} className="shrink-0 border-t border-border/60 bg-card/40 p-3 backdrop-blur-sm sm:p-4">
              <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-background/50 p-1.5 shadow-sm transition-shadow focus-within:border-[#d0d38f]/40 focus-within:ring-2 focus-within:ring-ring/20">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Ask about ${project.name}...`}
                  className="h-10 border-0 bg-transparent px-2 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                  aria-label="Preview chat message"
                  disabled={isResponding}
                />
                <Button
                  type="submit"
                  disabled={isResponding || !input.trim()}
                  className="h-10 w-10 shrink-0 rounded-lg p-0"
                  aria-label="Send message"
                >
                  <SendHorizontal className="h-4 w-4" />
                </Button>
              </div>
              <p className="mt-2 px-1 text-[11px] text-muted-foreground">
                Responses are streamed from the project RAG endpoint using this project&apos;s configured model.
              </p>
            </form>
          </CardContent>
        </Card>
      </motion.div>

      <div className="space-y-4">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: "easeOut", delay: reduceMotion ? 0 : 0.05 }}
        >
          <Card className="border-border/60 bg-card/45 shadow-sm backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileSearch className="h-4 w-4 text-[#f6ca83] light:text-[#8a6524]" />
                Suggested prompts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  disabled={isResponding}
                  className="w-full rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-left text-sm text-muted-foreground shadow-sm transition-all duration-200 hover:-translate-y-px hover:border-[#d0d38f]/30 hover:bg-background/60 hover:text-foreground hover:shadow disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  {prompt}
                </button>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: "easeOut", delay: reduceMotion ? 0 : 0.1 }}
        >
          <Card className="border-border/60 bg-card/45 shadow-sm backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Preview details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-0 text-sm text-muted-foreground">
              <p>
                <span className="font-medium text-foreground">Project:</span> {project.name}
              </p>
              <p>
                <span className="font-medium text-foreground">Mode:</span> Live streaming RAG preview
              </p>
              <p>
                <span className="font-medium text-foreground">LLM:</span> {project.llm_provider} / {project.llm_model}
              </p>
              <p className="break-all">
                <span className="font-medium text-foreground">Embedding:</span> {project.embedding_model}
              </p>
              <p>
                <span className="font-medium text-foreground">History:</span> In-memory only
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
