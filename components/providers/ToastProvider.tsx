"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, X } from "lucide-react";
import { generateId } from "@/lib/domain";
import type { ToastAction, ToastItem } from "@/types";

interface ToastContextValue {
  showToast: (options: {
    message: string;
    tone?: "default" | "error" | "success" | "warning";
    action?: ToastAction;
    secondaryAction?: ToastAction;
    durationMs?: number;
  }) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({
      message,
      tone = "default",
      action,
      secondaryAction,
      durationMs = 5000,
    }: {
      message: string;
      tone?: "default" | "error" | "success" | "warning";
      action?: ToastAction;
      secondaryAction?: ToastAction;
      durationMs?: number;
    }) => {
      const id = generateId("toast");
      setToasts((prev) => [...prev.slice(-2), { id, message, tone, action, secondaryAction }]);
      const timer = setTimeout(() => {
        dismissToast(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [dismissToast],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {/* DESIGN.md 5.2: bottom-20 lg:bottom-6 dark pill toast */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-50 shadow-lg ring-1 ring-white/10 dark:bg-slate-800 sm:max-w-xl sm:rounded-full"
          >
            {toast.tone === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            ) : toast.tone === "warning" ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            ) : toast.tone === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : null}
            <span className="leading-snug">{toast.message}</span>
            {toast.action ? (
              <button
                type="button"
                onClick={async () => {
                  await toast.action?.onClick();
                  dismissToast(toast.id);
                }}
                className="shrink-0 rounded-full bg-blue-500/20 px-2.5 py-0.5 text-xs font-semibold text-blue-300 transition-colors hover:bg-blue-500/30 hover:text-blue-200"
              >
                {toast.action.label}
              </button>
            ) : null}
            {toast.secondaryAction ? (
              <button
                type="button"
                onClick={async () => {
                  await toast.secondaryAction?.onClick();
                  dismissToast(toast.id);
                }}
                className="shrink-0 text-xs font-medium text-slate-300 underline underline-offset-2 hover:text-white"
              >
                {toast.secondaryAction.label}
              </button>
            ) : null}
            <button
              type="button"
              aria-label="알림 닫기"
              onClick={() => dismissToast(toast.id)}
              className="ml-0.5 shrink-0 rounded-full p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
