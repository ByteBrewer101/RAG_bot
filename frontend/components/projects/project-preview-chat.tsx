"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bot, FileSearch, SendHorizontal, Sparkles, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { DemoCitation, DemoMessage } from "@/lib/demo-data";

type ProjectPreviewChatProps = {
  projectName: string;
};

const SUGGESTED_PROMPTS = [
  "What does this project know about?",
  "Summarize the key documents in this project",
  "What sources can you cite for onboarding?",
];

const MOCK_CITATIONS: DemoCitation[] = [
  {
    id: "pc_1",
    documentId: "demo-doc-1",
    documentName: "Project knowledge base",
    chunkIndex: 2,
    snippet:
      "This project contains indexed documents that can be retrieved and cited in chat responses.",
  },
];

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `m_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function CitationPill({ citation }: { citation: DemoCitation }) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/50 p-2.5 shadow-sm">
      <p className="text-xs font-medium text-foreground">
        {citation.documentName} · chunk {citation.chunkIndex}
      </p>
      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{citation.snippet}</p>
    </div>
  );
}

function MessageBubble({ message }: { message: DemoMessage }) {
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
            ? "rounded-br-md border-[#d0d38f]/30 bg-[image:var(--gradient-primary)] text-[color:var(--primary-foreground)] shadow-md shadow-[#949d6a]/10"
            : "rounded-bl-md border-border/60 bg-background/65 text-foreground backdrop-blur-sm",
        )}
      >
        <p className="whitespace-pre-wrap leading-relaxed [word-break:break-word]">{message.content}</p>

        {message.citations && message.citations.length > 0 ? (
          <div className={cn("mt-3 space-y-2 border-t pt-3", isUser ? "border-black/10" : "border-border/60")}>
            <p
              className={cn(
                "text-xs font-medium uppercase tracking-wide",
                isUser ? "opacity-80" : "text-muted-foreground",
              )}
            >
              Sources
            </p>
            <div className="grid gap-2">
              {message.citations.map((citation) => (
                <CitationPill key={citation.id} citation={citation} />
              ))}
            </div>
          </div>
        ) : null}

        <p className={cn("mt-2 text-[11px]", isUser ? "opacity-75" : "text-muted-foreground")}>
          {message.createdAt}
        </p>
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

function createAssistantReply(projectName: string, question: string): DemoMessage {
  return {
    id: createId(),
    role: "assistant",
    content: `Demo preview for ${projectName}: I received your question — "${question}". In the live app, this response will be grounded in this project's indexed documents and include verifiable citations.`,
    createdAt: "Now",
    citations: MOCK_CITATIONS,
  };
}

export function ProjectPreviewChat({ projectName }: ProjectPreviewChatProps) {
  const reduceMotion = useReducedMotion();
  const [messages, setMessages] = React.useState<DemoMessage[]>([
    {
      id: "preview-welcome",
      role: "assistant",
      content: `Welcome to the ${projectName} preview. Ask a question to test how chat responses will look for this project. This is a mocked preview; connect the chat API to enable live retrieval.`,
      createdAt: "Now",
      citations: MOCK_CITATIONS.slice(0, 1),
    },
  ]);
  const [input, setInput] = React.useState("");
  const [isResponding, setIsResponding] = React.useState(false);
  const endRef = React.useRef<HTMLDivElement>(null);
  const responseTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "end" });
  }, [messages, isResponding, reduceMotion]);

  React.useEffect(() => {
    return () => {
      if (responseTimeoutRef.current) clearTimeout(responseTimeoutRef.current);
    };
  }, []);

  function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isResponding) return;

    const userMessage: DemoMessage = {
      id: createId(),
      role: "user",
      content: trimmed,
      createdAt: "Now",
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsResponding(true);

    responseTimeoutRef.current = setTimeout(() => {
      setMessages((prev) => [...prev, createAssistantReply(projectName, trimmed)]);
      setIsResponding(false);
    }, 650);
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    sendMessage(input);
  }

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
                  <Badge
                    variant="outline"
                    className="border-[#d0d38f]/30 bg-[#f6ca83]/10 text-[#f6ca83] light:text-[#8a6524]"
                  >
                    Mock
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Test the chat experience for <span className="font-medium text-foreground">{projectName}</span>.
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
                      Ask a question to see how responses and citations will appear.
                    </p>
                  </div>
                ) : (
                  messages.map((message) => <MessageBubble key={message.id} message={message} />)
                )}
                <AnimatePresence initial={false}>{isResponding ? <TypingIndicator /> : null}</AnimatePresence>
                <div ref={endRef} />
              </div>
            </div>

            <form onSubmit={onSubmit} className="shrink-0 border-t border-border/60 bg-card/40 p-3 backdrop-blur-sm sm:p-4">
              <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-background/50 p-1.5 shadow-sm transition-shadow focus-within:border-[#d0d38f]/40 focus-within:ring-2 focus-within:ring-ring/20">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Ask about ${projectName}...`}
                  className="h-10 border-0 bg-transparent px-2 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                  aria-label="Preview chat message"
                  disabled={isResponding}
                />
                <Button
                  type="submit"
                  disabled={isResponding || !input.trim()}
                  className="h-10 w-10 shrink-0 rounded-lg bg-[image:var(--gradient-primary)] p-0 text-[color:var(--primary-foreground)] shadow-sm transition-all hover:bg-[image:var(--gradient-primary-hover)] hover:shadow-md disabled:opacity-50"
                  aria-label="Send message"
                >
                  <SendHorizontal className="h-4 w-4" />
                </Button>
              </div>
              <p className="mt-2 px-1 text-[11px] text-muted-foreground">
                Demo preview. Responses are mocked and not retrieved from project documents.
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
                  onClick={() => sendMessage(prompt)}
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
                <span className="font-medium text-foreground">Project:</span> {projectName}
              </p>
              <p>
                <span className="font-medium text-foreground">Mode:</span> Mock preview, no API calls
              </p>
              <p>
                <span className="font-medium text-foreground">Citations:</span> Sample placeholders
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
