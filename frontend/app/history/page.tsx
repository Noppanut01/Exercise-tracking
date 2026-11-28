"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { localISODate, longDate } from "@/lib/dates";
import { DAY_WORDS, addDays, dayState, keepsStreak, monthDays, streakAt } from "@/lib/days";
import type { WorkoutLog, WorkoutSetSummary, WorkoutStats } from "@/types";
import { DaySheet } from "@/components/DaySheet";
import { AppBar } from "@/components/ui/AppBar";
import { CalendarDay } from "@/components/ui/CalendarDay";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { IconButton } from "@/components/ui/IconButton";
import { Skeleton, useShowSkeleton } from "@/components/ui/Skeleton";
import { StatTile } from "@/components/ui/StatTile";
import { StreakBadge } from "@/components/ui/StreakBadge";
import { Toast } from "@/components/ui/Toast";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
/** Single user: a few years of logs is small, so load them all for streak numbers. */
const LOG_LIMIT = 5000;

export default function HistoryPage() {
  const today = localISODate();
  const [ty, tm] = today.split("-").map(Number);
  const [month, setMonth] = useState({ y: ty, m: tm });

  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [stats, setStats] = useState<WorkoutStats | null>(null);
  const [sets, setSets] = useState<WorkoutSetSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const showSkeleton = useShowSkeleton(loading);
  const [selected, setSelected] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const dismissToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    try {
      const [l, s, st] = await Promise.all([api.listLogs({ limit: LOG_LIMIT }), api.getStats(), api.listSets()]);
      setLogs(l);
      setStats(s);
      setSets(st);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const byDate = useMemo(() => new Map(logs.map((l) => [l.date, l])), [logs]);
  const stateOf = useCallback((d: string) => dayState(byDate.get(d), d, today), [byDate, today]);

  const { days, offset } = monthDays(month.y, month.m);
  const isCurrentMonth = month.y === ty && month.m === tm;
  const monthLabel = new Date(month.y, month.m - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const shift = (n: number) =>
    setMonth(({ y, m }) => {
      const d = new Date(y, m - 1 + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() + 1 };
    });

  const monthWorkouts = days.filter((d) => stateOf(d) === "workout").length;
  const monthRest = days.filter((d) => stateOf(d) === "rest").length;

  const streak = stats?.current_streak ?? 0;
  const todayState = stateOf(today);
  const streakState = todayState !== "open" ? "lit" : streak > 0 ? "pending" : "zero";

  return (
    <>
      <AppBar title="History">
        {stats && (
          <StreakBadge
            count={streak}
            state={streakState}
            aria-label={streak > 0 ? `Current streak ${streak} days` : "No current streak"}
          />
        )}
      </AppBar>

      <div className="flex flex-col gap-4 px-4 pb-4">
        {error && <ErrorBanner title="Couldn't load your history" body="Nothing was lost; try again." onRetry={load} />}

        <section aria-label="Calendar" className="p-3 bg-surface-raised border-hairline border-border rounded-lg shadow-1">
          <div className="flex items-center justify-between gap-3 mb-2">
            <IconButton icon="chevron-left" aria-label="Previous month" iconSize={22} onClick={() => shift(-1)} />
            <h2 className="text-heading" aria-live="polite">
              {monthLabel}
            </h2>
            <IconButton
              icon="chevron-right"
              aria-label="Next month"
              iconSize={22}
              disabled={isCurrentMonth}
              onClick={() => shift(1)}
            />
          </div>

          {loading ? (
            <div aria-busy="true" aria-label="Loading calendar">
              {showSkeleton && <Skeleton className="h-timer-ring" radius="md" />}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-y-2">
                {WEEKDAYS.map((w, i) => (
                  <div key={i} aria-hidden className="pb-1 text-center text-caption font-semibold text-ink-muted">
                    {w}
                  </div>
                ))}
                {Array.from({ length: offset }, (_, i) => (
                  <div key={`pad-${i}`} aria-hidden />
                ))}
                {days.map((d, i) => {
                  const state = stateOf(d);
                  const col = (offset + i) % 7;
                  const kept = keepsStreak(state);
                  const chainLeft = kept && col > 0 && keepsStreak(stateOf(addDays(d, -1)));
                  const chainRight = kept && col < 6 && d < today && keepsStreak(stateOf(addDays(d, 1)));
                  const isToday = d === today;
                  const run = kept ? streakAt(d, stateOf) : 0;
                  const label = [
                    longDate(d),
                    isToday && "today",
                    DAY_WORDS[state] || "upcoming",
                    run > 0 && `streak day ${run}`,
                  ]
                    .filter(Boolean)
                    .join(", ");
                  return (
                    <div key={d}>
                      <CalendarDay
                        date={d}
                        state={state}
                        today={isToday}
                        chainLeft={chainLeft}
                        chainRight={chainRight}
                        selected={selected === d}
                        onPress={state === "future" ? undefined : () => setSelected(d)}
                        aria-label={label}
                      />
                    </div>
                  );
                })}
            </div>
          )}
        </section>

        <ul aria-label="Legend" className="flex flex-wrap gap-x-4 gap-y-2 text-caption text-ink-muted">
          <li className="inline-flex items-center gap-1">
            <i aria-hidden className="inline-block size-legend-dot rounded-full bg-primary" />
            Workout
          </li>
          <li className="inline-flex items-center gap-1">
            <i aria-hidden className="inline-block size-legend-dot rounded-full bg-rest-soft border-strong border-dashed border-rest" />
            Rest day
          </li>
          <li className="inline-flex items-center gap-1">
            <i aria-hidden className="inline-block size-legend-dot rounded-full border-hairline border-border-strong" />
            Missed
          </li>
          <li className="inline-flex items-center gap-1">
            <i aria-hidden className="inline-block size-legend-dot rounded-full border-strong border-ink" />
            Today
          </li>
          <li className="inline-flex items-center gap-1">
            <i aria-hidden className="inline-block w-legend-dot h-2 rounded-sm bg-primary opacity-40" />
            Streak chain
          </li>
        </ul>

        {!loading && !error && (
          <div className="grid grid-cols-2 gap-3">
            <StatTile label={isCurrentMonth ? "This month" : monthLabel} value={monthWorkouts} unit={monthWorkouts === 1 ? "workout" : "workouts"} />
            <StatTile label="Rest days" value={monthRest} />
          </div>
        )}
      </div>

      <DaySheet
        date={selected}
        log={selected ? byDate.get(selected) : undefined}
        sets={sets}
        onClose={() => setSelected(null)}
        onSaved={(msg) => {
          setSelected(null);
          setToast(msg);
          load();
        }}
      />
      <Toast message={toast} onDismiss={dismissToast} />
    </>
  );
}
