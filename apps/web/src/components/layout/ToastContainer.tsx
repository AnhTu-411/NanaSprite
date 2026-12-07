"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useAppStore } from "@/core/store/app-store";

export function ToastContainer() {
  const { toasts, dismissToast } = useAppStore();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-16 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 shadow-[var(--shadow-popover)]"
        >
          {t.tone === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
          ) : t.tone === "error" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sale)]" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[var(--ink-primary)]">
              {t.title}
            </p>
            {t.detail && (
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                {t.detail}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
