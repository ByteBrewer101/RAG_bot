import type { ChatChunk, ChatMessage, ChatRequest, ChatResponse, ChatTransport } from "../types";

export interface HttpTransportOptions {
  apiUrl: string;
  chatPath?: string;
  streamPath?: string;
  fetch?: typeof fetch;
  headers?: Record<string, string>;
}

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `msg_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

function getLatestUserQuery(messages: ChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg.role === "user" && msg.content.trim()) return msg.content.trim();
  }
  throw new Error("No user message found to send.");
}

async function parseErrorResponse(response: Response): Promise<string> {
  const fallback = `Request failed (${response.status})`;
  try {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { detail?: unknown; message?: string; error?: string };
      if (typeof payload?.detail === "string" && payload.detail.trim()) return payload.detail;
      if (Array.isArray(payload?.detail)) return fallback;
      if (typeof payload?.message === "string" && payload.message.trim()) return payload.message;
      if (typeof payload?.error === "string" && payload.error.trim()) return payload.error;
      return fallback;
    }
    const text = await response.text();
    return text.trim() || fallback;
  } catch {
    return fallback;
  }
}

function parseStreamError(data: string): string | null {
  const trimmed = data.trim();
  if (trimmed.startsWith("[ERROR:") && trimmed.endsWith("]")) {
    return trimmed.slice(7, -1).trim() || "Streaming chat request failed";
  }
  return null;
}

export class HttpTransport implements ChatTransport {
  private readonly apiUrl: string;
  private readonly chatPath: string;
  private readonly streamPath: string;
  private readonly fetchImpl: typeof fetch;
  private readonly extraHeaders: Record<string, string>;

  constructor(options: HttpTransportOptions) {
    const apiUrl = options.apiUrl?.trim().replace(/\/$/, "");
    if (!apiUrl) throw new Error("HttpTransport requires apiUrl");
    this.apiUrl = apiUrl;
    this.chatPath = options.chatPath ?? "/api/v1/queries/rag";
    this.streamPath = options.streamPath ?? "/api/v1/queries/rag/stream";
    this.fetchImpl = options.fetch ?? fetch.bind(globalThis);
    this.extraHeaders = options.headers ?? {};
  }

  private endpoint(path: string) {
    return `${this.apiUrl}${path.startsWith("/") ? path : `/${path}`}`;
  }

  private headers(publicKey: string): Headers {
    const headers = new Headers({
      Accept: "application/json, text/plain, */*",
      "Content-Type": "application/json",
      "X-Publishable-Key": publicKey,
      ...this.extraHeaders,
    });
    return headers;
  }

  async send(request: ChatRequest): Promise<ChatResponse> {
    const query = getLatestUserQuery(request.messages);
    const response = await this.fetchImpl(this.endpoint(this.chatPath), {
      method: "POST",
      headers: this.headers(request.publicKey),
      body: JSON.stringify({
        query,
        max_chunks: 5,
        score_threshold: 0.3,
        include_sources: true,
      }),
      signal: request.signal,
    });

    if (!response.ok) {
      throw new Error(await parseErrorResponse(response));
    }

    const payload = (await response.json()) as {
      response?: string;
      message?: string;
      created_at?: string;
    };

    const content =
      typeof payload.response === "string"
        ? payload.response
        : typeof payload.message === "string"
          ? payload.message
          : "";

    return {
      message: {
        id: createId(),
        role: "assistant",
        content,
        createdAt:
          typeof payload.created_at === "string" ? payload.created_at : new Date().toISOString(),
        status: "complete",
      },
    };
  }

  async *stream(request: ChatRequest): AsyncIterable<ChatChunk> {
    const query = getLatestUserQuery(request.messages);
    const response = await this.fetchImpl(this.endpoint(this.streamPath), {
      method: "POST",
      headers: this.headers(request.publicKey),
      body: JSON.stringify({
        query,
        max_chunks: 5,
        score_threshold: 0.3,
        include_sources: true,
      }),
      signal: request.signal,
    });

    if (!response.ok) {
      throw new Error(await parseErrorResponse(response));
    }

    if (!response.body) {
      throw new Error("Streaming response body is missing");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let doneReceived = false;

    const processData = function* (data: string): Generator<ChatChunk> {
      if (data === "[DONE]") {
        doneReceived = true;
        yield { type: "done" };
        return;
      }
      const error = parseStreamError(data);
      if (error) {
        yield { type: "error", error };
        return;
      }
      yield { type: "token", delta: data };
    };

    const processEventBlock = function* (block: string): Generator<ChatChunk> {
      const lines = block.split(/\r?\n/);
      const dataLines: string[] = [];
      for (const line of lines) {
        if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).replace(/^\s/, ""));
        }
      }
      if (dataLines.length === 0) return;
      yield* processData(dataLines.join("\n"));
    };

    try {
      while (true) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });

        let separatorIndex = buffer.indexOf("\n\n");
        while (separatorIndex !== -1) {
          const block = buffer.slice(0, separatorIndex).replace(/\r/g, "");
          buffer = buffer.slice(separatorIndex + 2);
          if (block.trim()) {
            for (const chunk of processEventBlock(block)) {
              yield chunk;
              if (chunk.type === "error" || chunk.type === "done") return;
            }
          }
          if (doneReceived) return;
          separatorIndex = buffer.indexOf("\n\n");
        }

        if (done) {
          const tail = buffer.replace(/\r/g, "").trim();
          if (tail) {
            for (const chunk of processEventBlock(tail)) {
              yield chunk;
              if (chunk.type === "error" || chunk.type === "done") return;
            }
          }
          break;
        }
      }

      if (!doneReceived) {
        yield { type: "done" };
      }
    } finally {
      try {
        reader.releaseLock();
      } catch {
        // ignore
      }
    }
  }
}
