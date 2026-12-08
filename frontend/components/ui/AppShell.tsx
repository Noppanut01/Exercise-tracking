"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/exercises", label: "Exercises", icon: "other" },
  { href: "/sets", label: "Sets", icon: "sets" },
  { href: "/history", label: "History", icon: "calendar" },
];

const isCurrent = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

/** Bottom tab bar on phones, top nav from 768px. Hidden during a workout session. */
/** Side insets for the notch when a phone is on its side (viewport-fit=cover). */
const SAFE_X = { paddingLeft: "env(safe-area-inset-left)", paddingRight: "env(safe-area-inset-right)" } as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  // The workout session and the sign-in page are full-screen, without navigation.
  const bare = /^\/sets\/[^/]+\/start/.test(pathname) || pathname === "/login";
  if (bare) return <>{children}</>;

  return (
    <div className="min-h-screen bg-surface">
      {/* Top nav (≥768px) */}
      <header className="hidden md:flex items-center gap-6 h-tap-session px-6 bg-surface-raised border-b-hairline border-border">
        <span className="flex items-center gap-2 text-heading font-bold">
          <Icon name="streak" size={22} filled className="text-streak" />
          Workout Logger
        </span>
        <nav aria-label="Main" className="flex gap-1">
          {TABS.map((t) => {
            const current = isCurrent(pathname, t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={current ? "page" : undefined}
                className={
                  "inline-flex items-center gap-2 min-h-tap-min px-3 rounded-md text-label transition-colors duration-fast ease-standard " +
                  (current ? "bg-primary-soft text-on-primary-soft" : "text-ink-muted hover:bg-surface-muted hover:text-ink")
                }
              >
                <Icon name={t.icon} size={18} />
                {t.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-content pb-tabbar-safe md:pb-8" style={SAFE_X}>
        {children}
      </main>

      {/* Bottom tab bar (<768px) */}
      <nav
        aria-label="Main"
        className="md:hidden fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 bg-surface-raised border-t-hairline border-border"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {TABS.map((t) => {
          const current = isCurrent(pathname, t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={current ? "page" : undefined}
              className={
                "flex flex-col items-center justify-center gap-1 h-tabbar-height min-w-tap-min text-caption font-semibold " +
                (current ? "text-primary" : "text-ink-muted")
              }
            >
              <span
                className={
                  "grid place-items-center w-tab-pill-w h-tab-pill-h rounded-full " +
                  (current ? "bg-primary-soft text-on-primary-soft" : "")
                }
              >
                <Icon name={t.icon} size={22} />
              </span>
              {t.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
