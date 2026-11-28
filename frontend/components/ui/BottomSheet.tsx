"use client";

import { useId, type ReactNode } from "react";
import { IconButton } from "./IconButton";
import { useModal } from "./useModal";

type BottomSheetProps = {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Pinned below the scrolling content. */
  actions?: ReactNode;
  /** Inside a workout session: 64px close button. */
  session?: boolean;
};

/** A panel from the bottom edge on phones; a centred dialog from 768px. */
export function BottomSheet({ title, open, onClose, children, actions, session = false }: BottomSheetProps) {
  const panelRef = useModal(open, onClose);
  const titleId = useId();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end pt-16 md:justify-center md:items-center md:p-6">
      <div className="absolute inset-0 bg-scrim" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={
          "relative flex flex-col max-h-full w-full bg-surface-raised shadow-3 rounded-t-xl " +
          "pt-2 px-5 pb-6 md:max-w-content md:rounded-xl md:pt-5 motion-safe:animate-sheet-in"
        }
      >
        <div aria-hidden className="w-10 h-1 rounded-full bg-border-strong mx-auto mb-3 md:hidden" />
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 id={titleId} className="text-heading">
            {title}
          </h2>
          <IconButton icon="close" aria-label="Close" onClick={onClose} iconSize={session ? 28 : 22} session={session} />
        </div>
        <div className="overflow-y-auto -mx-1 px-1 pb-1">{children}</div>
        {actions && <div className="flex flex-col gap-2 mt-4">{actions}</div>}
      </div>
    </div>
  );
}
