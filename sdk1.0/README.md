# ConvoxSDK

Plug-and-play React chat widget SDK for Convox AI chats. It provides ready-made, polished chat components that work in React and Next.js projects.

## Features

- Floating chat launcher button (bottom-right)
- Animated chat panel with message bubbles, composer, and streaming effect
- `ConvoxProvider` for public key configuration
- Light/dark theme option (`theme="light" | "dark"`)
- Mock transport with dummy data (normal response + SSE-style streaming interface)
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
    <ConvoxProvider publicKey={process.env.NEXT_PUBLIC_CONVOX_PUBLIC_KEY}>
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
  return <ChatWidget publicKey={process.env.NEXT_PUBLIC_CONVOX_PUBLIC_KEY} />;
}
```

## Public Key

- Primary: pass `publicKey` to `ConvoxProvider` or `ChatWidget`.
- Default env convention: `NEXT_PUBLIC_CONVOX_PUBLIC_KEY`.
- Best-effort fallback: `CONVOX_PUBLIC_KEY`.

## Theme

```tsx
<ConvoxProvider publicKey={process.env.NEXT_PUBLIC_CONVOX_PUBLIC_KEY} theme="dark">
  <ChatWidget />
</ConvoxProvider>
```

## Transport (current scope)

The SDK currently uses dummy data through a mock transport. The transport interface supports both:

- `send()` for normal HTTP request/response flows
- `stream()` for SSE/streaming token flows

You can pass a custom `transport` to `ConvoxProvider` or `ChatWidget` when your backend is ready.

## Development

```bash
npm install
npm run build
npm run typecheck
```

Build output includes JS bundles, type declarations, and `dist/styles.css`.
