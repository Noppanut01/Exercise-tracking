export type DayState = "workout" | "rest" | "missed" | "open" | "future";

type CalendarDayProps = {
  /** ISO date (YYYY-MM-DD). */
  date: string;
  /** "open" = today with nothing logged yet (never "missed"). */
  state: DayState;
  today?: boolean;
  chainLeft?: boolean;
  chainRight?: boolean;
  selected?: boolean;
  onPress?: () => void;
  /** e.g. "Wednesday 3 November, rest day, streak day 3". */
  "aria-label": string;
  /** 44px tall row (dashboard strip) instead of 48px (month grid). */
  compact?: boolean;
};

const DISC: Record<DayState, string> = {
  workout: "bg-primary text-on-primary",
  rest: "bg-rest-soft text-on-rest-soft",
  missed: "bg-surface-raised text-ink-muted font-medium",
  open: "bg-surface-raised text-ink",
  future: "bg-surface-raised text-ink-subtle font-normal",
};

/** States differ by shape and fill, not hue alone. A missed day is plain, never red. */
export function CalendarDay({
  date,
  state,
  today = false,
  chainLeft = false,
  chainRight = false,
  selected = false,
  onPress,
  compact = false,
  ...rest
}: CalendarDayProps) {
  const day = Number(date.slice(8, 10));
  // Border: today = solid ink ring (offset outside the disc on a workout day); rest = dashed rest ring.
  const border =
    today && state === "workout"
      ? "border-transparent ring-2 ring-ink ring-offset-2 ring-offset-surface-raised"
      : today
        ? "border-ink border-solid"
        : state === "rest"
          ? "border-rest border-dashed"
          : "border-transparent";
  const disabled = state === "future" || !onPress;

  return (
    <div className={`relative grid place-items-center ${compact ? "h-tap-min" : "h-tap-comfy"}`}>
      {chainLeft && <span aria-hidden className="absolute left-0 right-1/2 top-1/2 h-2 -mt-1 bg-primary opacity-40" />}
      {chainRight && <span aria-hidden className="absolute left-1/2 right-0 top-1/2 h-2 -mt-1 bg-primary opacity-40" />}
      <button
        type="button"
        disabled={disabled}
        onClick={onPress}
        aria-label={rest["aria-label"]}
        aria-current={today ? "date" : undefined}
        aria-pressed={onPress ? selected : undefined}
        className="relative z-10 grid place-items-center size-tap-min rounded-full disabled:cursor-default"
      >
        <span
          className={
            "grid place-items-center size-day-disc rounded-full border-strong text-label tabular-nums " +
            `${DISC[state]} ${border} ${selected ? "outline outline-focus outline-focus-ring outline-offset-2" : ""}`
          }
        >
          {day}
        </span>
      </button>
    </div>
  );
}
