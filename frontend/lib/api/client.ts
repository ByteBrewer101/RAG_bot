import { clearSession, getAccessToken } from "@/lib/auth/session";
import type { ApiErrorPayload } from "@/types/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

export const AUTH_UNAUTHORIZED_EVENT = "convox:auth-unauthorized";

export class ApiError extends Error {
  status: number;
  payload?: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

function formatDetail(detail: ApiErrorPayload["detail"]): string | null {
  if (!detail) return null;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object" && "msg" in item) {
          const msg = item.msg;
          return typeof msg === "string" ? msg : null;
        }
        return null;
      })
      .filter((msg): msg is string => Boolean(msg));
    return messages.length > 0 ? messages.join(", ") : null;
  }
  if (typeof detail === "object") {
    const msg = (detail as { message?: unknown }).message;
    if (typeof msg === "string") return msg;
  }
  return null;
}

export function getApiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError) return error.message || fallback;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => undefined) : await response.text().catch(() => undefined);

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (payload && typeof payload === "object") {
      const err = payload as ApiErrorPayload;
      message = formatDetail(err.detail) || err.message || err.error || message;
    } else if (typeof payload === "string" && payload.trim()) {
      message = payload;
    }
    throw new ApiError(message, response.status, payload);
  }

  return payload as T;
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  auth?: boolean;
};

export function notifyUnauthorized() {
  if (typeof window === "undefined") return;
  clearSession();
  window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, auth = false, headers, ...init } = options;
  const requestHeaders = new Headers(headers);
  let attachedAuthToken = false;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  if (body !== undefined && !isFormData && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }
  if (!requestHeaders.has("Accept")) {
    requestHeaders.set("Accept", "application/json");
  }
  if (auth) {
    const token = getAccessToken();
    if (token) {
      requestHeaders.set("Authorization", `Bearer ${token}`);
      attachedAuthToken = true;
    }
  }

  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: requestHeaders,
      body: body === undefined ? undefined : isFormData ? (body as FormData) : JSON.stringify(body),
    });
  } catch (error) {
    if (error instanceof Error) {
      throw new ApiError(error.message || "Network request failed", 0, error);
    }
    throw new ApiError("Network request failed", 0, error);
  }

  try {
    return await parseResponse<T>(response);
  } catch (error) {
    if (error instanceof ApiError && attachedAuthToken && error.status === 401) {
      notifyUnauthorized();
    }
    throw error;
  }
}

export { API_BASE_URL };
