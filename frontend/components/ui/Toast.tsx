"use client";

import { useEffect } from "react";
import { Icon } from "./Icon";

type ToastProps = {
  /** One line, past tense, no exclamation marks: "Exercise deleted". */
  message: string | null;
  action?: { label: string; onClick: () => void };
  /** Defaults to 4s, or 6s with an action. */
  duration?: number;
  onDismiss: () => void;
};

/** One toast at a time, above the tab bar. */
export function Toast({ message, action, duration, onDismiss }: ToastProps) {
  const ms = duration ?? (action ? 6000 : 4000);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDismiss, ms);
    return () => clearTimeout(t);
  }, [message, ms, onDismiss]);

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-tabbar-height md:bottom-0 z-40 flex justify-center px-4 pb-4 pointer-events-none"
    >
      {message && (
        <div className="pointer-events-auto inline-flex items-center gap-3 py-3 pr-2 pl-4 rounded-md bg-ink text-surface-raised shadow-2 text-small font-medium motion-safe:animate-toast-in">
          <Icon name="check" size={20} />
          <span>{message}</span>
          {action && (
            <button
              type="button"
              onClick={action.onClick}
              className="min-h-tap-min px-3 underline text-small font-semibold"
            >
              {action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
