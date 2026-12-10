"use client";

import type { ReactNode } from "react";
import { AppSessionProvider } from "@/components/providers/AppSessionProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AppSessionProvider>{children}</AppSessionProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
