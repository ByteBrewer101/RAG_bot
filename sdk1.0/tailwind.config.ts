import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  important: ".convox-sdk",
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--convox-border))",
        input: "hsl(var(--convox-input))",
        ring: "hsl(var(--convox-ring))",
        background: "hsl(var(--convox-background))",
        foreground: "hsl(var(--convox-foreground))",
        primary: {
          DEFAULT: "hsl(var(--convox-primary))",
          foreground: "hsl(var(--convox-primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--convox-secondary))",
          foreground: "hsl(var(--convox-secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--convox-muted))",
          foreground: "hsl(var(--convox-muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--convox-accent))",
          foreground: "hsl(var(--convox-accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--convox-destructive))",
          foreground: "hsl(var(--convox-destructive-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--convox-card))",
          foreground: "hsl(var(--convox-card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--convox-radius)",
        md: "calc(var(--convox-radius) - 2px)",
        sm: "calc(var(--convox-radius) - 4px)",
      },
      boxShadow: {
        convox: "0 20px 45px -20px rgba(15, 23, 42, 0.45), 0 8px 20px -12px rgba(15, 23, 42, 0.3)",
      },
      keyframes: {
        "convox-dot": {
          "0%, 80%, 100%": { transform: "scale(0.75)", opacity: "0.45" },
          "40%": { transform: "scale(1)", opacity: "1" },
        },
      },
      animation: {
        "convox-dot": "convox-dot 1.2s infinite ease-in-out",
      },
    },
  },
  plugins: [],
};

export default config;
