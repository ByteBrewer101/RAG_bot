"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type ThemeValue = "default" | "light";

export const THEME_KEY = "theme";
const THEME_EVENT = "convox-theme-change";

export function resolveTheme(): ThemeValue {
  if (typeof document === "undefined") return "default";
  return document.documentElement.classList.contains("light") ? "light" : "default";
}

export function applyTheme(next: ThemeValue) {
  const root = document.documentElement;
  root.classList.remove("light", "dark-marketing");
  if (next === "light") root.classList.add("light");
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {}
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<ThemeValue>(THEME_EVENT, { detail: next }));
  }
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeValue>("default");
  const themeRef = useRef<ThemeValue>("default");

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const sync = () => {
      try {
        const stored = localStorage.getItem(THEME_KEY);
        if (stored === "light" || stored === "default") {
          themeRef.current = stored;
          setThemeState(stored);
          return;
        }
      } catch {}
      const resolved = resolveTheme();
      themeRef.current = resolved;
      setThemeState(resolved);
    };

    sync();

    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY) sync();
    };
    const onThemeChange = (e: Event) => {
      const detail = (e as CustomEvent<ThemeValue>).detail;
      if (detail === "light" || detail === "default") {
        if (themeRef.current === detail) return;
        themeRef.current = detail;
        setThemeState(detail);
      } else {
        sync();
      }
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(THEME_EVENT, onThemeChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(THEME_EVENT, onThemeChange);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const next: ThemeValue = themeRef.current === "light" ? "default" : "light";
    applyTheme(next);
    themeRef.current = next;
    setThemeState(next);
  }, []);

  const setTheme = useCallback((next: ThemeValue) => {
    applyTheme(next);
    themeRef.current = next;
    setThemeState(next);
  }, []);

  return {
    theme,
    isLight: theme === "light",
    toggleTheme,
    setTheme,
  };
}
