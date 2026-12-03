import type { ChatTransport } from "../types";
import { resolveApiUrl } from "./env";
import { HttpTransport } from "./http-transport";
import { MockTransport } from "./mock-transport";

export interface CreateDefaultTransportOptions {
  apiUrl?: string;
}

export function createDefaultTransport(options: CreateDefaultTransportOptions = {}): ChatTransport {
  const apiUrl = resolveApiUrl(options.apiUrl);
  if (apiUrl) {
    return new HttpTransport({ apiUrl });
  }
  return new MockTransport();
}
