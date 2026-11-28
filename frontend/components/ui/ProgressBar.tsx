type ProgressBarProps = {
  value: number;
  max: number;
  /** Text label for assistive tech, e.g. "Exercise 2 of 5". */
  label: string;
  /** One segment per set; `value` sets are done, the next one is current. */
  segmented?: boolean;
  /** Continuous bar only: the fill turns `rest` during a rest. */
  tone?: "primary" | "rest";
  /** Segmented only: highlight the set after the done ones as current. */
  showCurrent?: boolean;
};

export function ProgressBar({ value, max, label, segmented = false, tone = "primary", showCurrent = true }: ProgressBarProps) {
  const aria = { role: "progressbar", "aria-valuenow": value, "aria-valuemin": 0, "aria-valuemax": max, "aria-label": label } as const;

  if (segmented) {
    return (
      <div {...aria} className="grid grid-flow-col auto-cols-fr gap-1">
        {Array.from({ length: max }, (_, i) => (
          <i
            key={i}
            className={
              "block h-progress-seg rounded-full transition-colors duration-base ease-standard " +
              (i < value ? "bg-primary" : i === value && showCurrent ? "bg-primary opacity-45" : "bg-timer-track")
            }
          />
        ))}
      </div>
    );
  }

  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div {...aria} className="h-2 rounded-full bg-timer-track overflow-hidden">
      <i
        className={`block h-full rounded-full transition-all duration-base ease-standard ${tone === "rest" ? "bg-rest" : "bg-primary"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
