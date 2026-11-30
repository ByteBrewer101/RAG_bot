import type { ChatTransport } from "../types";
import { MockTransport } from "./mock-transport";

export function createDefaultTransport(): ChatTransport {
  return new MockTransport();
}
