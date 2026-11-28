import { Icon } from "./Icon";

export type StreakState = "lit" | "pending" | "zero";

type StreakBadgeProps = {
  count: number;
  /** lit = today logged (workout or rest), pending = today not logged yet, zero = no streak. */
  state: StreakState;
  /** e.g. "Current streak 12 days, today logged". */
  "aria-label": string;
  /** Play the +1 bump once (a workout added to the streak). Never for a rest day. */
  bump?: boolean;
};

const STATE: Record<StreakState, string> = {
  lit: "bg-warning-soft text-streak border-transparent",
  pending: "bg-transparent text-warning border-warning border-dashed",
  zero: "bg-surface-muted text-ink-muted border-transparent",
};

export function StreakBadge({ count, state, bump = false, ...rest }: StreakBadgeProps) {
  return (
    <span
      role="img"
      aria-label={rest["aria-label"]}
      className={
        "inline-flex items-center gap-1 py-1 pr-3 pl-2 rounded-full border-strong text-button font-bold tabular-nums " +
        `${STATE[state]} ${bump ? "motion-safe:animate-bump" : ""}`
      }
    >
      <Icon name="streak" size={20} filled={state === "lit"} />
      {count}
    </span>
  );
}
