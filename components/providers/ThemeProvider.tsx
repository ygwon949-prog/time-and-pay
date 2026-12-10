"use client";

import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import type { ThemeMode } from "@/types";

export const THEME_STORAGE_KEY = "time-and-pay-theme";

interface ThemeContextValue {
  mode: ThemeMode;
  resolved: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getFallbackTheme(): ThemeMode {
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

function applyThemeToDom(resolved: ThemeMode) {
  const root = document.documentElement;
  root.setAttribute("data-theme", resolved);
  if (resolved === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("light");

  // Re-apply synchronously before paint after hydration/StrictMode remount (Next.js 16 guide)
  useLayoutEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const effectiveMode: ThemeMode =
        saved === "light" || saved === "dark" ? saved : getFallbackTheme();
      if (saved && saved !== effectiveMode) {
        window.localStorage.setItem(THEME_STORAGE_KEY, effectiveMode);
      }
      applyThemeToDom(effectiveMode);
      startTransition(() => {
        setModeState(effectiveMode);
      });
    } catch {
      applyThemeToDom("light");
    }
  }, []);

  const setMode = useCallback((nextMode: ThemeMode) => {
    setModeState(nextMode);
    applyThemeToDom(nextMode);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextMode);
    } catch {
      // ignore
    }
  }, []);

  const cycleTheme = useCallback(() => {
    const next: ThemeMode = mode === "light" ? "dark" : "light";
    setMode(next);
  }, [mode, setMode]);

  return (
    <ThemeContext.Provider value={{ mode, resolved: mode, setMode, cycleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
