# ConvoxSDK

Plug-and-play React chat widget SDK for Convox AI chats. It provides ready-made, polished chat components that work in React and Next.js projects.

## Features

- Floating chat launcher button (bottom-right)
- Animated chat panel with message bubbles, composer, and streaming responses
- `ConvoxProvider` for publishable key and API configuration
- Light/dark theme option (`theme="light" | "dark"`)
- Built-in HTTP transport for Convox SDK chat endpoints (publishable-key auth)
- Mock transport for local UI demos
- Tailwind-built, precompiled CSS for plug-and-play usage
- Vendored shadcn/ui-style primitives and Framer Motion microanimations

## Install

```bash
npm install convoxsdk
```

## Quick Start (Next.js / React)

```tsx
import "convoxsdk/styles.css";
import { ConvoxProvider, ChatWidget } from "convoxsdk";

export default function App() {
  return (
    <ConvoxProvider
      publicKey={process.env.NEXT_PUBLIC_CONVOX_PUBLIC_KEY}
      apiUrl={process.env.NEXT_PUBLIC_CONVOX_API_URL}
    >
      <ChatWidget />
    </ConvoxProvider>
  );
}
```

### Standalone shortcut

```tsx
import "convoxsdk/styles.css";
import { ChatWidget } from "convoxsdk";

export function SupportChat() {
  return (
    <ChatWidget
      publicKey={process.env.NEXT_PUBLIC_CONVOX_PUBLIC_KEY}
      apiUrl={process.env.NEXT_PUBLIC_CONVOX_API_URL}
    />
  );
}
```

## Configuration

### Publishable key

- Primary: pass `publicKey` to `ConvoxProvider` or `ChatWidget`.
- Env fallback: `NEXT_PUBLIC_CONVOX_PUBLIC_KEY`, then `CONVOX_PUBLIC_KEY`.
- The key is sent as `X-Publishable-Key` to the Convox backend.

### API URL

- Primary: pass `apiUrl` to `ConvoxProvider` or `ChatWidget`.
- Env fallback: `NEXT_PUBLIC_CONVOX_API_URL`, then `CONVOX_API_URL`.
- Example: `https://api.your-convox-host.com`

## Theme

```tsx
<ConvoxProvider
  publicKey={process.env.NEXT_PUBLIC_CONVOX_PUBLIC_KEY}
  apiUrl={process.env.NEXT_PUBLIC_CONVOX_API_URL}
  theme="dark"
>
  <ChatWidget />
</ConvoxProvider>
```

## Transport

By default, the SDK uses `HttpTransport` when an `apiUrl` is available. It calls the same RAG endpoints used by the project preview, authenticated with the publishable key:

- `POST /api/v1/queries/rag` (normal response)
- `POST /api/v1/queries/rag/stream` (streaming response)

The transport interface supports both:

- `send()` for normal HTTP request/response flows
- `stream()` for streaming token flows

You can pass a custom `transport` to `ConvoxProvider` or `ChatWidget` to override the default behavior.

```tsx
import { ChatWidget, HttpTransport } from "convoxsdk";

const transport = new HttpTransport({ apiUrl: "https://api.example.com" });

<ChatWidget publicKey="pk_live_..." transport={transport} />;
```

## Development

```bash
npm install
npm run build
npm run typecheck
```

Build output includes JS bundles, type declarations, and `dist/styles.css`.
