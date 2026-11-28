"use client";

import { useEffect, useState } from "react";

/** A placeholder block. Size it with the real component's classes (e.g. "h-4 w-full"). */
export function Skeleton({
  className = "",
  radius = "sm",
}: {
  className?: string;
  /** Match the real component: sm for text lines, md for tiles, lg for cards. */
  radius?: "sm" | "md" | "lg";
}) {
  const r = { sm: "rounded-sm", md: "rounded-md", lg: "rounded-lg" }[radius];
  return (
    <span aria-hidden className={`block relative overflow-hidden bg-surface-muted ${r} ${className}`}>
      <span className="absolute inset-0 opacity-60 bg-gradient-to-r from-transparent via-surface-raised to-transparent -translate-x-full motion-safe:animate-shimmer motion-reduce:hidden" />
    </span>
  );
}

/** Skeletons show after 300ms of waiting, not immediately. */
export function useShowSkeleton(loading: boolean, delayMs = 300) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!loading) {
      setShow(false);
      return;
    }
    const t = setTimeout(() => setShow(true), delayMs);
    return () => clearTimeout(t);
  }, [loading, delayMs]);
  return show;
}
