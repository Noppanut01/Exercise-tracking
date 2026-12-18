import type { WorkoutLog } from "@/types";
import type { DayState } from "@/components/ui/CalendarDay";
import { localISODate } from "./dates";

export const DAY_WORDS: Record<DayState, string> = {
  workout: "workout",
  rest: "rest day",
  missed: "nothing logged",
  open: "not logged yet",
  future: "",
};

/** Calendar state of a day. An unlogged today is "open", never "missed". */
export function dayState(log: WorkoutLog | undefined, iso: string, today: string): DayState {
  if (iso > today) return "future";
  if (log?.is_rest_day) return "rest";
  if (log && (log.completed_sets.length > 0 || log.activities.length > 0)) return "workout";
  return iso === today ? "open" : "missed";
}

/** A day that keeps the streak going (lenient mode). Today counts while it's still open. */
export const keepsStreak = (s: DayState) => s === "workout" || s === "rest" || s === "open";

/** ISO date `n` days after `iso`. */
export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return localISODate(new Date(y, m - 1, d + n));
}

/** Dates of a month (1-based month) and the Monday-first offset of its first day. */
export function monthDays(year: number, month: number): { days: string[]; offset: number } {
  const count = new Date(year, month, 0).getDate();
  const days = Array.from({ length: count }, (_, i) => localISODate(new Date(year, month - 1, i + 1)));
  const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  return { days, offset };
}

/**
 * Workout days in the unbroken run ending at `iso` (rest days keep it, don't add).
 * Same rule as calculateStreaks() in lib/server/logs.ts.
 */
export function streakAt(iso: string, stateOf: (d: string) => DayState): number {
  let n = 0;
  for (let d = iso; ; d = addDays(d, -1)) {
    const s = stateOf(d);
    if (s === "workout") n++;
    else if (s !== "rest" && !(s === "open" && d === iso)) break;
    if (n > 3660) break;
  }
  return n;
}

/** "45 min · 5.2 km" for an activity. */
export function activitySummary(a: { duration_seconds: number; distance_km?: number | null }): string {
  const min = Math.round(a.duration_seconds / 60);
  const time = min >= 60 ? `${Math.floor(min / 60)} h ${min % 60 ? `${min % 60} min` : ""}`.trim() : `${min} min`;
  return a.distance_km ? `${time} · ${+a.distance_km.toFixed(2)} km` : time;
}
