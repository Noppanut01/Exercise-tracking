import type { ReactNode } from "react";

/** A screen's app bar: title (title style) and optional trailing actions. */
export function AppBar({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="flex items-center gap-2 min-h-appbar pr-2 pl-4">
      <h1 className="flex-1 text-title font-bold">{title}</h1>
      {children}
    </header>
  );
}
