"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import { lastNDates, localISODate, longDate, shortWeekday } from "@/lib/dates";
import type { WorkoutLog, WorkoutStats } from "@/types";
import { AppBar } from "@/components/ui/AppBar";
import { Button } from "@/components/ui/Button";
import { CalendarDay } from "@/components/ui/CalendarDay";
import { DAY_WORDS, activitySummary, dayState } from "@/lib/days";
import { ActivitySheet } from "@/components/ActivitySheet";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { List } from "@/components/ui/List";
import { ListRow } from "@/components/ui/ListRow";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Skeleton, useShowSkeleton } from "@/components/ui/Skeleton";
import { StatTile } from "@/components/ui/StatTile";
import { StreakBadge, type StreakState } from "@/components/ui/StreakBadge";
import { TodayCard, type TodayState } from "@/components/ui/TodayCard";
import { Toast } from "@/components/ui/Toast";

const STRIP_DAYS = 5;

export default function HomePage() {
  const [stats, setStats] = useState<WorkoutStats | null>(null);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const showSkeleton = useShowSkeleton(loading);
  const [restBusy, setRestBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const dismissToast = useCallback(() => setToast(null), []);

  const today = localISODate();
  const strip = lastNDates(STRIP_DAYS);

  const signOut = async () => {
    await api.logout().catch(() => {});
    window.location.href = "/login";
  };

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const days = lastNDates(STRIP_DAYS);
      const [s, l] = await Promise.all([
        api.getStats(),
        api.listLogs({ start_date: days[0], end_date: days[days.length - 1] }),
      ]);
      setStats(s);
      setLogs(l);
      setError(null);
    } catch {
      setError("Couldn't load your dashboard. Nothing was lost; try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const todayLog = logs.find((l) => l.date === today);
  const todayState: TodayState = todayLog?.is_rest_day
    ? "rest"
    : todayLog && (todayLog.completed_sets.length > 0 || todayLog.activities.length > 0)
      ? "done"
      : "pending";
  const streak = stats?.current_streak ?? 0;
  const streakState: StreakState = todayState !== "pending" ? "lit" : streak > 0 ? "pending" : "zero";
  const streakLabel =
    streakState === "lit"
      ? `Current streak ${streak} days, today logged`
      : streakState === "pending"
        ? `Current streak ${streak} days, log today to keep it`
        : "No current streak. Start a streak today";

  const [activityOpen, setActivityOpen] = useState(false);
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  const removeActivity = async () => {
    if (!removing) return;
    try {
      setRemoveBusy(true);
      await api.removeActivity(today, removing.id);
      setToast("Activity removed");
      setRemoving(null);
      await load();
    } catch {
      setRemoving(null);
      setError("Couldn't remove the activity. Try again.");
    } finally {
      setRemoveBusy(false);
    }
  };

  const markRestDay = async () => {
    try {
      setRestBusy(true);
      if (todayLog) await api.updateLog(today, { is_rest_day: true });
      else await api.createLog({ date: today, is_rest_day: true, completed_sets: [] });
      setToast("Rest day saved");
      await load();
    } catch {
      setError("Couldn't save the rest day. Try again.");
    } finally {
      setRestBusy(false);
    }
  };

  return (
    <>
      <AppBar title="Today">
        {stats && <StreakBadge count={streak} state={streakState} aria-label={streakLabel} />}
      </AppBar>

      <div className="flex flex-col gap-4 px-4 pb-4">
        {error && <ErrorBanner title="Something went wrong" body={error} onRetry={load} />}

        {loading && !stats && (
          <div aria-busy="true" aria-label="Loading dashboard" className="flex flex-col gap-4">
            {showSkeleton && (
              <>
                <Skeleton className="h-tap-session-xl " radius="lg" />
                <div className="grid grid-cols-2 gap-3">
                  <Skeleton className="col-span-2 h-tap-session-xl " radius="lg" />
                  <Skeleton className="h-tap-session-xl " radius="lg" />
                  <Skeleton className="h-tap-session-xl " radius="lg" />
                </div>
              </>
            )}
          </div>
        )}

        {stats && (
          <>
            <TodayCard
              state={todayState}
              completedSets={todayLog?.completed_sets.map((s) => ({ name: s.set_name, note: s.notes })) ?? []}
              restNote={todayLog?.rest_day_note}
              streak={streak}
              logHref="/sets"
              onRestDay={markRestDay}
              restLoading={restBusy}
              activities={
                todayLog?.activities.map((a) => ({ id: a.id, name: a.exercise_name, detail: activitySummary(a) })) ?? []
              }
              onLogActivity={() => setActivityOpen(true)}
              onRemoveActivity={(id) => {
                const a = todayLog?.activities.find((x) => x.id === id);
                if (a) setRemoving({ id, name: a.exercise_name });
              }}
            />

            <div className="grid grid-cols-2 gap-3">
              <StatTile
                hero
                label="Current streak"
                value={streak}
                unit={streak === 1 ? "day" : "days"}
                sub={`Longest ${stats.longest_streak} · rest days keep it going`}
              />
              <StatTile label="Longest" value={stats.longest_streak} unit="days" />
              <StatTile label="This week" value={stats.workouts_this_week} />
              <StatTile label="This month" value={stats.workouts_this_month} />
              <StatTile label="Total" value={stats.total_workouts} />
            </div>

            {todayState === "done" && stats.most_used_sets.length > 0 ? (
              <section className="flex flex-col gap-2">
                <SectionTitle title="Most used sets" link={{ href: "/sets", label: "All sets" }} />
                <List label="Most used sets">
                  {stats.most_used_sets.map((s) => (
                    <ListRow key={s.set_name} title={s.set_name} subtitle={`Done ${s.count}×`} />
                  ))}
                </List>
              </section>
            ) : (
              <section className="flex flex-col gap-2">
                <SectionTitle title={`Last ${STRIP_DAYS} days`} link={{ href: "/history", label: "History" }} />
                <ol className="grid grid-cols-5 gap-2">
                  {strip.map((d) => {
                    const isToday = d === today;
                    const state = dayState(logs.find((l) => l.date === d), d, today);
                    return (
                      <li key={d} className="flex flex-col items-center">
                        <span aria-hidden className="text-caption text-ink-muted">
                          {shortWeekday(d)}
                        </span>
                        <CalendarDay
                          compact
                          date={d}
                          state={state}
                          today={isToday}
                          aria-label={`${longDate(d)}${isToday ? ", today" : ""}, ${DAY_WORDS[state]}`}
                        />
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}

            <nav aria-label="Quick links" className="flex flex-wrap gap-2">
              <Button href="/exercises" variant="secondary" size="sm" icon="other">
                Exercises
              </Button>
              <Button href="/sets" variant="secondary" size="sm" icon="sets">
                Sets
              </Button>
              <Button href="/history" variant="secondary" size="sm" icon="calendar">
                History
              </Button>
              <Button variant="ghost" size="sm" onClick={signOut}>
                Sign out
              </Button>
            </nav>
          </>
        )}
      </div>

      <ActivitySheet
        open={activityOpen}
        date={today}
        onClose={() => setActivityOpen(false)}
        onSaved={(_, name) => {
          setActivityOpen(false);
          setToast(`${name} logged`);
          load();
        }}
      />
      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing?.name ?? "activity"}?`}
        body="It comes off today's log. Your streak may change."
        confirmLabel="Remove activity"
        cancelLabel="Keep it"
        loading={removeBusy}
        onConfirm={removeActivity}
        onCancel={() => setRemoving(null)}
      />
      <Toast message={toast} onDismiss={dismissToast} />
    </>
  );
}
