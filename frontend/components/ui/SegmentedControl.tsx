"use client";

import { useRef } from "react";
import { Icon, type IconName } from "./Icon";

type Option<T extends string> = { value: T; label: string; icon: IconName };

type SegmentedControlProps<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Accessible name for the radiogroup, e.g. "Squats type". */
  label: string;
  /** Stretch to the container width. */
  block?: boolean;
};

/** Two or three mutually exclusive options. The word is always paired with an icon. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  block = false,
}: SegmentedControlProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const move = (from: number, dir: 1 | -1) => {
    const next = (from + dir + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`${block ? "grid w-full" : "inline-grid"} grid-flow-col auto-cols-fr gap-1 p-1 rounded-md bg-surface-muted`}
    >
      {options.map((o, i) => {
        const checked = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                e.preventDefault();
                move(i, 1);
              } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                e.preventDefault();
                move(i, -1);
              }
            }}
            className={
              "inline-flex items-center justify-center gap-2 min-h-10 min-w-segment px-4 rounded-sm text-label " +
              "transition-colors duration-fast ease-standard " +
              (checked ? "bg-primary text-on-primary shadow-1" : "bg-transparent text-ink-muted hover:text-ink")
            }
          >
            <Icon name={o.icon} size={18} />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
