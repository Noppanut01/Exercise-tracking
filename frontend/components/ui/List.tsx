import type { ReactNode } from "react";

/** The card that holds ListRows (`wl-list`). Rows are separated by hairlines, not gaps. */
export function List({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul
      aria-label={label}
      className="bg-surface-raised border-hairline border-border rounded-lg overflow-hidden"
    >
      {children}
    </ul>
  );
}
