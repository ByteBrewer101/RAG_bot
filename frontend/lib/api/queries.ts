import { API_BASE_URL, ApiError, notifyUnauthorized } from "@/lib/api/client";
import { getAccessToken } from "@/lib/auth/session";
import type { RAGRequest, RAGStreamHandlers } from "@/types/query";

function parseStreamError(data: string): string | null {
  const trimmed = data.trim();
  if (trimmed.startsWith("[ERROR:") && trimmed.endsWith("]")) {
    return trimmed.slice(7, -1).trim() || "Streaming RAG query failed";
  }
  return null;
}

export const queriesApi = {
  async streamRag(request: RAGRequest, handlers: RAGStreamHandlers, signal?: AbortSignal): Promise<void> {
    const token = getAccessToken();
    const headers = new Headers({
      Accept: "text/plain, text/event-stream, */*",
      "Content-Type": "application/json",
    });
    if (token) headers.set("Authorization", `Bearer ${token}`);

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/api/v1/queries/rag/stream`, {
        method: "POST",
        headers,
        body: JSON.stringify({ ...request, stream: true }),
        signal,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      throw new ApiError(error instanceof Error ? error.message : "Network request failed", 0, error);
    }

    if (!response.ok) {
      let message = `Request failed (${response.status})`;
      try {
        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          const payload = (await response.json()) as {
            detail?: unknown;
            message?: string;
            error?: string;
          };
          if (typeof payload?.detail === "string") {
            message = payload.detail;
          } else if (payload?.detail && typeof payload.detail === "object") {
            const detailObj = payload.detail as { message?: string; code?: string; remaining?: number; limit?: number };
            if (typeof detailObj.message === "string") {
              message = detailObj.message;
              if (typeof detailObj.remaining === "number" && typeof detailObj.limit === "number") {
                message = `${detailObj.message} (${detailObj.remaining}/${detailObj.limit} remaining)`;
              }
            }
          } else if (typeof payload?.message === "string") {
            message = payload.message;
          } else if (typeof payload?.error === "string") {
            message = payload.error;
          }
        } else {
          const text = await response.text();
          if (text.trim()) message = text.trim();
        }
      } catch {
        // ignore parse errors
      }
      if (token && response.status === 401) notifyUnauthorized();
      throw new ApiError(message, response.status);
    }

    if (!response.body) {
      throw new ApiError("Streaming response body is missing", 0);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let doneReceived = false;

    const processData = (data: string) => {
      if (data === "[DONE]") {
        doneReceived = true;
        handlers.onDone?.();
        return;
      }
      const error = parseStreamError(data);
      if (error) {
        throw new ApiError(error, 500);
      }
      handlers.onToken(data);
    };

    const processEventBlock = (block: string) => {
      const lines = block.split(/\r?\n/);
      const dataLines: string[] = [];
      for (const line of lines) {
        if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).replace(/^\s/, ""));
        }
      }
      if (dataLines.length === 0) return;
      processData(dataLines.join("\n"));
    };

    try {
      while (true) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });

        let separatorIndex = buffer.indexOf("\n\n");
        while (separatorIndex !== -1) {
          const block = buffer.slice(0, separatorIndex).replace(/\r/g, "");
          buffer = buffer.slice(separatorIndex + 2);
          if (block.trim()) processEventBlock(block);
          if (doneReceived) return;
          separatorIndex = buffer.indexOf("\n\n");
        }

        if (done) {
          const tail = buffer.replace(/\r/g, "").trim();
          if (tail) processEventBlock(tail);
          break;
        }
      }

      if (!doneReceived) handlers.onDone?.();
    } catch (error) {
      if (error instanceof ApiError) {
        handlers.onError?.(error.message);
        throw error;
      }
      if (error instanceof DOMException && error.name === "AbortError") {
        throw error;
      }
      const message = error instanceof Error ? error.message : "Streaming RAG query failed";
      handlers.onError?.(message);
      throw new ApiError(message, 0, error);
    } finally {
      try {
        reader.releaseLock();
      } catch {
        // ignore
      }
    }
  },
};
