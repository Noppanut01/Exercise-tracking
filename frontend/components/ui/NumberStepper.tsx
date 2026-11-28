"use client";

import { useEffect, useId, useRef } from "react";
import { Icon } from "./Icon";

type NumberStepperProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  /** 1 for reps and sets, 5 or 15 for seconds. */
  step?: number;
  /** Shown small after the value: "s", "×", "reps". */
  unit?: string;
  onChange: (value: number) => void;
  /** 64px buttons and num-stat value, for mid-workout use. */
  size?: "md" | "lg";
  disabled?: boolean;
};

const HOLD_DELAY = 400;
const HOLD_REPEAT = 100;

export function NumberStepper({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
  size = "md",
  disabled = false,
}: NumberStepperProps) {
  const labelId = useId();
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  // Keep the latest value for long-press repeats.
  const valueRef = useRef(value);
  valueRef.current = value;
  const timers = useRef<{ t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> }>({});
  const stopHold = () => {
    clearTimeout(timers.current.t);
    clearInterval(timers.current.i);
  };
  useEffect(() => stopHold, []);

  const bump = (dir: 1 | -1) => {
    const next = clamp(valueRef.current + dir * step);
    if (next !== valueRef.current) onChange(next);
  };

  const startHold = (dir: 1 | -1) => {
    bump(dir);
    stopHold();
    timers.current.t = setTimeout(() => {
      timers.current.i = setInterval(() => bump(dir), HOLD_REPEAT);
    }, HOLD_DELAY);
  };

  const btn = size === "lg" ? "size-tap-session" : "size-tap-comfy";
  const atMin = value <= min;
  const atMax = value >= max;

  const button = (dir: 1 | -1) => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={`${dir === 1 ? "Increase" : "Decrease"} ${label}`}
      disabled={disabled || (dir === 1 ? atMax : atMin)}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        startHold(dir);
      }}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          bump(dir);
        }
      }}
      className={`grid place-items-center flex-none ${btn} bg-transparent text-ink hover:bg-surface-muted disabled:text-ink-subtle disabled:bg-transparent disabled:cursor-not-allowed`}
    >
      <Icon name={dir === 1 ? "plus" : "minus"} size={size === "lg" ? 24 : 20} />
    </button>
  );

  return (
    <div className="flex flex-col gap-1 min-w-0">
      <span id={labelId} className="text-caption text-ink-muted">
        {label}
      </span>
      <div className="flex w-full items-stretch rounded-md overflow-hidden border-hairline border-border-strong bg-surface-field">
        {button(-1)}
        <output
          role="spinbutton"
          tabIndex={disabled ? -1 : 0}
          aria-labelledby={labelId}
          aria-valuenow={value}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuetext={unit ? `${value} ${unit}` : String(value)}
          aria-disabled={disabled || undefined}
          onKeyDown={(e) => {
            if (disabled) return;
            const keys: Record<string, () => void> = {
              ArrowUp: () => bump(1),
              ArrowRight: () => bump(1),
              ArrowDown: () => bump(-1),
              ArrowLeft: () => bump(-1),
              Home: () => onChange(min),
              End: () => onChange(max),
            };
            if (keys[e.key]) {
              e.preventDefault();
              keys[e.key]();
            }
          }}
          className={
            "flex-1 min-w-0 grid place-items-center px-2 tabular-nums border-x-hairline border-border " +
            "focus-visible:outline-offset-0 " +
            (size === "lg" ? "text-num-stat" : "text-button-xl")
          }
        >
          <span>
            {value}
            {unit && <small className="ml-1 text-caption text-ink-muted">{unit}</small>}
          </span>
        </output>
        {button(1)}
      </div>
    </div>
  );
}
