"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

export type ToastVariant = "success" | "error";

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
}

export interface ToastApi {
  success: (message: string) => void;
  error: (message: string) => void;
}

const TOAST_DURATION_MS = 5000;
const MAX_VISIBLE_TOASTS = 3;

/**
 * Minimal toast stack used across the EcoCycle dashboards.
 *
 * Kept deliberately dependency-free so it can be dropped into any client
 * page: call `useToast()` for the `toast.success` / `toast.error` helpers
 * and render `<ToastViewport toasts={toasts} onDismiss={dismissToast} />`
 * once inside the page (or inside a self-contained action component).
 */
export function useToast(): {
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  toast: ToastApi;
} {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));

    const timerId = timersRef.current.get(id);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      timersRef.current.delete(id);
    }
  }, []);

  const pushToast = useCallback((variant: ToastVariant, message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    setToasts((prev) =>
      [...prev, { id, variant, message }].slice(-MAX_VISIBLE_TOASTS)
    );

    const timerId = window.setTimeout(() => {
      timersRef.current.delete(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, TOAST_DURATION_MS);

    timersRef.current.set(id, timerId);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const toast = useMemo<ToastApi>(
    () => ({
      success: (message: string) => pushToast("success", message),
      error: (message: string) => pushToast("error", message),
    }),
    [pushToast]
  );

  return { toasts, dismissToast, toast };
}

export function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-4 z-[60] flex flex-col items-stretch gap-2.5 sm:inset-x-auto sm:right-6 sm:top-20 sm:w-80"
    >
      {toasts.map((item) => {
        const isSuccess = item.variant === "success";

        return (
          <div
            key={item.id}
            role={isSuccess ? "status" : "alert"}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 shadow-lg ${
              isSuccess
                ? "border-[#047857]/25 bg-white text-[#064E3B]"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {isSuccess ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            )}

            <p className="flex-1 text-xs font-medium leading-relaxed">
              {item.message}
            </p>

            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              aria-label="Dismiss notification"
              className={`-m-1 rounded-lg p-1 ${
                isSuccess
                  ? "text-[#065F46]/70 hover:bg-[#ECFDF5]"
                  : "text-red-700 hover:bg-red-100"
              }`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
