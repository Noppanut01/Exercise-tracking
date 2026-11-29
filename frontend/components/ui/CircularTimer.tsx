"use client";

/** ready = the short get-ready before a time-based exercise. */
export type TimerMode = "work" | "rest" | "ready";

type CircularTimerProps = {
  total: number;
  remaining: number;
  mode: TimerMode;
  paused?: boolean;
  /** Line under the digits, e.g. "Moves on by itself". */
  nextLabel?: string;
  /** sm = 160px ring (.wl-timer-sm), used when a how-to picture shares the screen. */
  size?: "md" | "sm";
};

const SIZE = 280; // --timer-ring
const STROKE = 14;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;
const URGENT_AT = 10;
const MODE_LABEL: Record<TimerMode, string> = { work: "Work", rest: "Rest", ready: "Get ready" };

/** `m:ss` from 60s and up, plain seconds below. */
export function formatTimer(s: number) {
  if (s < 60) return String(s);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The big countdown ring of a workout session. Announcements live with the consumer. */
export function CircularTimer({ total, remaining, mode, paused = false, nextLabel, size = "md" }: CircularTimerProps) {
  const sm = size === "sm";
  // timer-urgent is for the last 10s of a real countdown only, never the get-ready.
  const urgent = mode !== "ready" && !paused && remaining <= URGENT_AT && remaining > 0;
  const fraction = total > 0 ? remaining / total : 0;

  const arc = paused ? "stroke-ink-subtle" : urgent ? "stroke-timer-urgent" : mode === "rest" ? "stroke-timer-rest" : "stroke-timer-work";
  const label = paused ? "text-ink-muted" : urgent ? "text-timer-urgent" : mode === "rest" ? "text-rest" : "text-timer-work";
  const digits = paused ? "text-ink-muted" : urgent ? "text-timer-urgent motion-safe:animate-tick" : "text-ink";

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={`${paused ? "Paused" : MODE_LABEL[mode]}, ${remaining} seconds left`}
      className={`relative grid place-items-center flex-none ${sm ? "size-timer-ring-sm" : "size-timer-ring"}`}
    >
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden className="absolute inset-0 size-full -rotate-90">
        <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" strokeWidth={STROKE} className="stroke-timer-track" />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - fraction)}
          className={`${arc} motion-safe:transition-ring motion-safe:duration-tick motion-safe:ease-linear`}
        />
      </svg>
      <div className="relative text-center">
        <div className={`text-label ${label}`}>{paused ? "Paused" : MODE_LABEL[mode]}</div>
        <div className={`${sm ? "text-num-hero" : "text-num-timer"} tabular-nums ${digits}`}>{formatTimer(remaining)}</div>
        {nextLabel && <div className={`${sm ? "text-caption" : "text-small"} text-ink-muted`}>{nextLabel}</div>}
      </div>
    </div>
  );
}
