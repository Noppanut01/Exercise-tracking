import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icon";

type AppBarProps = {
  title: string;
  /** Leading back link (chevron-left), e.g. from the set editor to the list. */
  back?: { href: string; label: string };
  /** Trailing actions. */
  children?: ReactNode;
};

/** A screen's app bar: optional back link, title (title style) and trailing actions. */
export function AppBar({ title, back, children }: AppBarProps) {
  return (
    <header className={`flex items-center gap-2 min-h-appbar pr-2 ${back ? "pl-2" : "pl-4"}`}>
      {back && (
        <Link
          href={back.href}
          aria-label={back.label}
          className="inline-grid place-items-center flex-none size-tap-min rounded-full text-ink hover:bg-surface-muted"
        >
          <Icon name="chevron-left" size={22} />
        </Link>
      )}
      <h1 className="flex-1 min-w-0 text-title font-bold">{title}</h1>
      {children}
    </header>
  );
}
