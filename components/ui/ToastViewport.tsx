"use client";

import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import type { ToastItem } from "@/lib/state/gmailStore";
import { cn } from "@/lib/utils";

interface ToastViewportProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const TOAST_STYLES: Record<ToastItem["variant"], string> = {
  success: "border-emerald-200 bg-card text-ink dark:border-emerald-900",
  error: "border-danger/30 bg-card text-ink",
  info: "border-line bg-card text-ink",
};

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 flex flex-col gap-2 sm:w-88 pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === "success"
            ? CheckCircle2
            : toast.variant === "error"
              ? AlertCircle
              : Info;
        const iconColor =
          toast.variant === "success"
            ? "text-success"
            : toast.variant === "error"
              ? "text-danger"
              : "text-muted";

        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-xl border px-3.5 py-3 shadow-lg animate-in fade-in-0 slide-in-from-bottom-2 duration-150",
              TOAST_STYLES[toast.variant],
            )}
          >
            <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", iconColor)} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-muted break-words">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-ink cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
