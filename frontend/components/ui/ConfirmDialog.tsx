"use client";

import { useId } from "react";
import { Button } from "./Button";
import { useModal } from "./useModal";

type ConfirmDialogProps = {
  open: boolean;
  /** States the consequence: "Delete Push-up?" */
  title: string;
  /** Says what happens, never blames. */
  body: string;
  /** Names the action: "Delete exercise", not "OK". */
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
  /** Inside a workout session: 64px buttons. */
  session?: boolean;
};

/** Blocking yes-or-no for destructive actions. Focus starts on the safe choice; Escape cancels. */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  loading = false,
  session = false,
}: ConfirmDialogProps) {
  const panelRef = useModal(open, onCancel);
  const titleId = useId();
  const bodyId = useId();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-scrim" onClick={onCancel} aria-hidden />
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        className="relative w-full max-w-dialog bg-surface-raised rounded-xl shadow-3 pt-6 px-5 pb-5 text-center motion-safe:animate-toast-in"
      >
        <h2 id={titleId} className="text-heading">
          {title}
        </h2>
        <p id={bodyId} className="mt-2 text-small text-ink-muted">
          {body}
        </p>
        <div className="grid gap-2 mt-5">
          <Button variant="destructive" size={session ? "lg" : "md"} block loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
          <Button variant="secondary" size={session ? "lg" : "md"} block data-autofocus onClick={onCancel}>
            {cancelLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
