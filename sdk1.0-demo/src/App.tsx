import "convoxsdk/styles.css";
import { useState } from "react";
import { ChatWidget, ConvoxProvider, type ConvoxTheme } from "convoxsdk";

export default function App() {
  const [theme, setTheme] = useState<ConvoxTheme>("light");

  return (
    <ConvoxProvider publicKey="pk_demo_convox_123" theme={theme}>
      <div className={`page ${theme === "dark" ? "page-dark" : ""}`}>
        <header className="hero">
          <p className="eyebrow">ConvoxSDK Demo</p>
          <h1>Chat widget, ready to drop in.</h1>
          <p className="sub">
            This demo renders the <code>ChatWidget</code> inside a <code>ConvoxProvider</code>. Click the
            button in the bottom-right corner to open the chat.
          </p>
          <div className="theme-toggle">
            <span className="theme-label">Theme</span>
            <button
              type="button"
              className={`theme-btn ${theme === "light" ? "active" : ""}`}
              onClick={() => setTheme("light")}
            >
              Light
            </button>
            <button
              type="button"
              className={`theme-btn ${theme === "dark" ? "active" : ""}`}
              onClick={() => setTheme("dark")}
            >
              Dark
            </button>
          </div>
        </header>

        <main className="content">
          <div className="card">
            <h2>What to try</h2>
            <ul>
              <li>Open the floating chat button.</li>
              <li>Send a message and watch the dummy streaming response.</li>
              <li>Toggle light/dark theme.</li>
              <li>Press Esc or the close button to dismiss the panel.</li>
            </ul>
          </div>
          <div className="card muted">
            <h2>Config</h2>
            <p>
              Public key: <code>pk_demo_convox_123</code>
            </p>
            <p>Theme: <code>{theme}</code></p>
            <p>Transport: mock HTTP + SSE-style streaming (dummy data).</p>
          </div>
        </main>
      </div>
      <ChatWidget />
    </ConvoxProvider>
  );
}
