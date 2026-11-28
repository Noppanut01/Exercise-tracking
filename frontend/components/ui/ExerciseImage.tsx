"use client";

import { useEffect, useState } from "react";
import type { ExerciseCategory } from "@/types";
import { CategoryChip } from "./CategoryChip";

type ExerciseImageProps = {
  /** Picture URLs. Two or more are frames of one move (start → end) and play in a loop. */
  srcs: string[];
  /** Describes the move, e.g. "How to do Plank". */
  alt: string;
  /** thumb = 44px tile in lists; full = the how-to picture in a sheet; fill = fills its (sized) parent. */
  size?: "thumb" | "full" | "fill";
  /** Thumb only: show the category icon tile when there's no picture. */
  category?: ExerciseCategory;
};

const FRAME_MS = 1000;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** An exercise's how-to picture. Multi-frame pictures alternate once a second; under reduced motion they sit side by side. */
export function ExerciseImage({ srcs, alt, size = "thumb", category }: ExerciseImageProps) {
  const reduced = usePrefersReducedMotion();
  const [frame, setFrame] = useState(0);
  // Thumbs stay still (a list of moving tiles is noise); only the full picture plays.
  const animate = size !== "thumb" && srcs.length > 1 && !reduced;

  useEffect(() => {
    if (!animate) return;
    const t = window.setInterval(() => setFrame((f) => (f + 1) % srcs.length), FRAME_MS);
    return () => window.clearInterval(t);
  }, [animate, srcs.length]);

  if (srcs.length === 0) {
    return category ? <CategoryChip form="icon" category={category} /> : null;
  }

  if (size === "thumb") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={srcs[0]}
        alt=""
        aria-hidden
        loading="lazy"
        className="flex-none size-tap-min rounded-md object-cover bg-surface-muted"
      />
    );
  }

  if (size === "fill") {
    // Frames stack absolutely, so the picture takes the parent's height and never pushes the layout.
    const shown = reduced ? srcs.slice(0, 2) : srcs;
    return (
      <div role="img" aria-label={alt} className={`absolute inset-0 ${reduced && shown.length > 1 ? "grid grid-cols-2 gap-2" : ""}`}>
        {shown.map((s, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={s}
            src={s}
            alt=""
            aria-hidden
            className={
              "size-full object-contain rounded-lg " +
              (reduced && shown.length > 1
                ? ""
                : `absolute inset-0 ${(animate ? frame : 0) === i ? "opacity-100" : "opacity-0"}`)
            }
          />
        ))}
      </div>
    );
  }

  if (srcs.length > 1 && reduced) {
    return (
      <div role="img" aria-label={alt} className="grid grid-cols-2 gap-2">
        {srcs.slice(0, 2).map((s) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={s} src={s} alt="" aria-hidden className="w-full max-h-timer-ring object-contain rounded-lg bg-surface-muted" />
        ))}
      </div>
    );
  }

  return (
    <div role="img" aria-label={alt} className="relative">
      {srcs.map((s, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={s}
          src={s}
          alt=""
          aria-hidden
          className={
            "w-full max-h-timer-ring object-contain rounded-lg bg-surface-muted " +
            (i === 0 ? "" : "absolute inset-0 h-full ") +
            ((animate ? frame : 0) === i ? "opacity-100" : "opacity-0")
          }
        />
      ))}
    </div>
  );
}
