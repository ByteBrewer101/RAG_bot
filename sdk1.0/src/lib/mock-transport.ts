import type { ChatChunk, ChatMessage, ChatRequest, ChatResponse, ChatTransport } from "../types";

const DEMO_REPLIES = [
  "I can help with that. This response is coming from ConvoxSDK's mock transport, so you can validate the chat UI and streaming experience before wiring your backend.",
  "Great question. With ConvoxSDK, you can pass a public key through ConvoxProvider and plug in a real transport later for normal HTTP or SSE streaming.",
  "Thanks for the message! Right now I'm using dummy data, but the same widget UI can render real assistant responses token by token when connected to your backend.",
];

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `msg_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timeout = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", onAbort);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function pickReply(messages: ChatMessage[]) {
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const seed = (lastUser?.content.length ?? 0) + messages.length;
  const base = DEMO_REPLIES[seed % DEMO_REPLIES.length];
  if (lastUser?.content) {
    const snippet = lastUser.content.trim().slice(0, 60);
    return `You asked: "${snippet}${lastUser.content.trim().length > 60 ? "..." : ""}". ${base}`;
  }
  return base;
}

function chunkText(text: string) {
  // Split into small token-like chunks for a natural streaming effect.
  const parts = text.match(/\S+\s*/g);
  return parts && parts.length > 0 ? parts : [text];
}

export class MockTransport implements ChatTransport {
  async send(request: ChatRequest): Promise<ChatResponse> {
    await sleep(650, request.signal);
    const content = pickReply(request.messages);
    return {
      message: {
        id: createId(),
        role: "assistant",
        content,
        createdAt: new Date().toISOString(),
        status: "complete",
      },
    };
  }

  async *stream(request: ChatRequest): AsyncIterable<ChatChunk> {
    const content = pickReply(request.messages);
    const chunks = chunkText(content);
    let assembled = "";

    await sleep(350, request.signal);

    for (const delta of chunks) {
      await sleep(45 + Math.floor(Math.random() * 55), request.signal);
      assembled += delta;
      yield { type: "token", delta };
    }

    yield {
      type: "done",
      message: {
        id: createId(),
        role: "assistant",
        content: assembled.trim(),
        createdAt: new Date().toISOString(),
        status: "complete",
      },
    };
  }
}
