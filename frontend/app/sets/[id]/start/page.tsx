"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { localISODate } from "@/lib/dates";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { buildSteps, workTarget, type Step, type WorkStep } from "@/lib/session";
import type { WorkoutLog, WorkoutSet, WorkoutStats } from "@/types";
import { Button } from "@/components/ui/Button";
import { CATEGORY_META } from "@/components/ui/CategoryChip";
import { CircularTimer } from "@/components/ui/CircularTimer";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { ExerciseImage } from "@/components/ui/ExerciseImage";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SessionButton } from "@/components/ui/SessionButton";
import { Skeleton, useShowSkeleton } from "@/components/ui/Skeleton";
import { StreakBadge } from "@/components/ui/StreakBadge";
import { Textarea } from "@/components/ui/Textarea";

/**
 * A running countdown: `endAt` while counting, `left` frozen while paused.
 * `ready` = the 3-second get-ready before a time-based exercise; when it ends the exercise's own
 * countdown (`workSeconds`) starts by itself.
 */
type Clock = { total: number; left: number; endAt: number | null; ready?: boolean; workSeconds?: number };

/** Get-ready seconds before every time-based exercise (owner, 2026-11-29). */
const GET_READY = 3;

const readyClock = (workSeconds: number): Clock => ({
  total: GET_READY,
  left: GET_READY,
  endAt: Date.now() + GET_READY * 1000,
  ready: true,
  workSeconds,
});

const URGENT_AT = 10;

/** Short beep + vibration at the end of a countdown. Never the only signal: the screen changes too. */
function useBeep() {
  const ctx = useRef<AudioContext | null>(null);
  // Unlock audio on the first tap (browsers block sound before a gesture).
  useEffect(() => {
    const unlock = () => {
      try {
        ctx.current ??= new AudioContext();
        void ctx.current.resume();
      } catch {}
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);
  return useCallback(() => {
    try {
      navigator.vibrate?.(200);
      const ac = ctx.current;
      if (!ac || ac.state !== "running") return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.2, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.35);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.35);
    } catch {}
  }, []);
}

/** Keep the screen on during a session, where supported. */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const request = async () => {
      try {
        lock = (await navigator.wakeLock?.request("screen")) ?? null;
      } catch {}
    };
    const onVisible = () => document.visibilityState === "visible" && request();
    request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release().catch(() => {});
    };
  }, []);
}

export default function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const beep = useBeep();
  useWakeLock();
  /** Landscape and either short (a phone on its side) or large (tablet, laptop): picture left, the rest right. */
  const twoCol = useMediaQuery(TWO_COL_QUERY);
  /** Short screens get the 160px ring and the smaller reps count. */
  const short = useMediaQuery(SHORT_QUERY);

  const [set, setSet] = useState<WorkoutSet | null>(null);
  const [loadError, setLoadError] = useState(false);
  const showSkeleton = useShowSkeleton(!set && !loadError);
  const [stats, setStats] = useState<WorkoutStats | null>(null);
  const [todayLog, setTodayLog] = useState<WorkoutLog | null>(null);

  const steps = useMemo(() => (set ? buildSteps(set.exercises) : []), [set]);
  const [idx, setIdx] = useState(0);
  /** Reps work only: waiting for "Start next set" after a rest. */
  const [waiting, setWaiting] = useState(false);
  const [clock, setClock] = useState<Clock | null>(null);
  const [finished, setFinished] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [quitOpen, setQuitOpen] = useState(false);
  const pausedBeforeQuit = useRef(false);
  const startedAt = useRef(Date.now());
  const [elapsedMin, setElapsedMin] = useState(0);

  const [note, setNote] = useState("");
  const [logging, setLogging] = useState(false);
  const [logError, setLogError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const today = localISODate();
      const [s, st, logs] = await Promise.all([
        api.getSet(id),
        api.getStats().catch(() => null),
        api.listLogs({ start_date: today, end_date: today }).catch(() => []),
      ]);
      setSet(s);
      setStats(st);
      setTodayLog(logs.find((l) => l.date === today) ?? null);
      startedAt.current = Date.now();
    } catch {
      setLoadError(true);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  /** Enter step `i`: timed steps start counting by themselves, reps wait for the user. */
  const enter = useCallback(
    (i: number, prev: Step | undefined) => {
      if (i >= steps.length) {
        setClock(null);
        setFinished(true);
        setElapsedMin(Math.max(1, Math.round((Date.now() - startedAt.current) / 60000)));
        setAnnounce("Set complete");
        return;
      }
      const step = steps[i];
      setIdx(i);
      if (step.kind === "rest") {
        setWaiting(false);
        setClock({ total: step.seconds, left: step.seconds, endAt: Date.now() + step.seconds * 1000 });
      } else if (step.exercise.type === "time") {
        setWaiting(false);
        setClock(readyClock(step.exercise.duration_seconds ?? 0));
        setAnnounce(`Get ready: ${step.exercise.exercise.name}`);
      } else {
        setClock(null);
        setWaiting(prev?.kind === "rest");
      }
    },
    [steps]
  );

  // Start the first step once the set has loaded.
  useEffect(() => {
    if (steps.length > 0) enter(0, undefined);
  }, [steps, enter]);

  const next = useCallback(() => enter(idx + 1, steps[idx]), [enter, idx, steps]);

  // Tick: derive seconds left from the end time, so it never drifts.
  useEffect(() => {
    if (!clock || clock.endAt === null) return;
    const t = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((clock.endAt! - Date.now()) / 1000));
      if (left !== clock.left) {
        if (left === URGENT_AT && !clock.ready) setAnnounce("10 seconds left");
        setClock({ ...clock, left });
      }
    }, 200);
    return () => window.clearInterval(t);
  }, [clock]);

  // At zero: beep, announce, and move on by itself (rests and time-based work only).
  useEffect(() => {
    if (!clock || clock.left > 0 || clock.endAt === null) return;
    beep();
    if (clock.ready) {
      // Get-ready is over: the exercise countdown starts by itself.
      const d = clock.workSeconds ?? 0;
      setClock({ total: d, left: d, endAt: Date.now() + d * 1000 });
      setAnnounce("Go");
      return;
    }
    const step = steps[idx];
    setAnnounce(step?.kind === "rest" ? "Rest is over" : "Time's up");
    next();
  }, [clock, beep, steps, idx, next]);

  const paused = clock !== null && clock.endAt === null;
  const pause = () => clock && clock.endAt !== null && setClock({ ...clock, endAt: null });
  const resume = () => clock && clock.endAt === null && setClock({ ...clock, endAt: Date.now() + clock.left * 1000 });
  /** Time-based work only: start this exercise over, get-ready included (also un-pauses). */
  const restart = () => {
    const step = steps[idx];
    if (step?.kind !== "work" || step.exercise.type !== "time") return;
    setClock(readyClock(step.exercise.duration_seconds ?? 0));
    setAnnounce("Starting over. Get ready");
  };

  const openQuit = () => {
    pausedBeforeQuit.current = paused;
    pause();
    setQuitOpen(true);
  };
  const cancelQuit = () => {
    setQuitOpen(false);
    if (!pausedBeforeQuit.current) resume();
  };

  const logToToday = async () => {
    if (!set) return;
    setLogging(true);
    setLogError(null);
    const entry = { set_id: set.id, notes: note.trim() || undefined };
    try {
      if (todayLog) {
        await api.updateLog(todayLog.date, {
          is_rest_day: false,
          completed_sets: [...todayLog.completed_sets.map((s) => ({ set_id: s.set_id, notes: s.notes })), entry],
        });
      } else {
        await api.createLog({ date: localISODate(), is_rest_day: false, completed_sets: [entry] });
      }
      router.push("/");
    } catch {
      setLogError("Couldn't log it. Your workout is still here; try again.");
      setLogging(false);
    }
  };

  const liveRegion = (
    <div aria-live="polite" className="sr-only">
      {announce}
    </div>
  );

  // ---------- Loading / error / empty ----------
  if (!set || steps.length === 0) {
    return (
      <main className="flex flex-col gap-4 min-h-dvh p-4 bg-surface" style={SAFE_AREA}>
        <div className="flex items-center">
          <IconButton icon="close" session aria-label="Back to sets" onClick={() => router.push("/sets")} />
        </div>
        {loadError && <ErrorBanner title="Couldn't load this set" body="Nothing was lost; try again." onRetry={load} />}
        {!set && !loadError && showSkeleton && (
          <div aria-busy="true" aria-label="Loading set" className="flex flex-col items-center gap-6 mt-8">
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="size-timer-ring" radius="lg" />
          </div>
        )}
        {set && steps.length === 0 && (
          <div className="mt-8">
            <EmptyState
              icon="sets"
              title="This set has no exercises"
              body="Add exercises to the set, then start it again."
              action={<Button href={`/sets/${set.id}`} icon="edit">Edit set</Button>}
            />
          </div>
        )}
      </main>
    );
  }

  const exerciseCount = new Set(set.exercises.map((e) => e.id)).size;

  // ---------- Finish ----------
  if (finished) {
    const wasWorkoutDay = !!todayLog && !todayLog.is_rest_day && todayLog.completed_sets.length > 0;
    const streak = (stats?.current_streak ?? 0) + (wasWorkoutDay ? 0 : 1);
    return (
      <main className="flex flex-col gap-4 min-h-dvh max-w-content mx-auto p-4 bg-surface" style={SAFE_AREA}>
        {liveRegion}
        <div className="flex-1 grid place-items-center">
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="grid place-items-center size-finish-mark rounded-full bg-primary text-on-primary motion-safe:animate-bump">
              <Icon name="check" size={48} />
            </div>
            <h1 className="mt-3 text-title-lg">Set complete</h1>
            <p className="text-ink-muted tabular-nums">
              {set.name} · {elapsedMin} min · {exerciseCount} {exerciseCount === 1 ? "exercise" : "exercises"}
            </p>
            {stats && (
              <div className="mt-2">
                <StreakBadge
                  count={streak}
                  state="lit"
                  bump={!wasWorkoutDay}
                  aria-label={`Streak ${streak} days once you log today`}
                />
              </div>
            )}
          </div>
        </div>
        {logError && <ErrorBanner title="Something went wrong" body={logError} />}
        <Textarea label="Note (optional)" placeholder="How did it feel?" value={note} onChange={(e) => setNote(e.target.value)} />
        <SessionButton label="Log to today" icon="check" loading={logging} onClick={logToToday} />
      </main>
    );
  }

  // ---------- Running ----------
  const step = steps[idx];
  const work: WorkStep = step.kind === "work" ? step : step.next;
  const restOwner = step.kind === "rest" ? (steps[idx - 1] as WorkStep | undefined) : undefined;

  // Overall progress: work steps done out of all work steps.
  const workSteps = steps.filter((s) => s.kind === "work");
  const doneWork = steps.slice(0, idx).filter((s) => s.kind === "work").length;

  // Header counts and the set segments follow the exercise being done (or just done, during a rest).
  const shown: WorkStep = step.kind === "work" ? step : restOwner ?? work;
  const isReps = shown.exercise.type === "reps";
  const setsDone = step.kind === "rest" ? shown.setIndex + 1 : shown.setIndex;
  const setLabel = isReps && shown.setCount > 1
    ? step.kind === "rest"
      ? `Set ${setsDone}/${shown.setCount} done`
      : `Set ${shown.setIndex + 1}/${shown.setCount}`
    : "";

  const exerciseCountLabel = `Exercise ${shown.exIndex + 1}/${set.exercises.length}`;
  // Side by side on short landscape screens (to fit) and on large landscape screens when there's a picture.
  const pictureNow = step.kind === "work" && hasPicture(step);
  const sideBySide = twoCol && (short || pictureNow);
  const cat = CATEGORY_META[work.exercise.exercise.category];

  return (
    <main
      className={`flex flex-col mx-auto bg-surface ${sideBySide ? `h-dvh ${short ? "gap-2 px-4 py-2" : "gap-4 p-4"}` : "min-h-dvh max-w-content gap-4 p-4"}`}
      style={SAFE_AREA}
    >
      {liveRegion}

      <div className="flex items-center justify-between gap-2">
        <IconButton icon="close" session aria-label="Quit workout" onClick={openQuit} />
        <span className="text-label text-ink-muted tabular-nums">{exerciseCountLabel}</span>
        <span className="min-w-tap-session text-right text-label text-ink-muted tabular-nums">{setLabel}</span>
      </div>

      <ProgressBar
        value={doneWork}
        max={workSteps.length}
        label={`${exerciseCountLabel}, ${doneWork} of ${workSteps.length} steps done`}
        tone={step.kind === "rest" ? "rest" : "primary"}
      />
      {isReps && shown.setCount > 1 && (
        <ProgressBar
          segmented
          value={setsDone}
          max={shown.setCount}
          showCurrent={step.kind === "work"}
          label={`Set ${Math.min(setsDone + 1, shown.setCount)} of ${shown.setCount}`}
        />
      )}

      {step.kind === "rest" ? (
        <Stage
          twoCol={sideBySide}
          heading={
            <div className="text-center">
              <h1 className="text-title-lg">Rest</h1>
              <p className="text-ink-muted">
                {step.betweenSets
                  ? "Breathe. Next set when you're ready."
                  : step.next.exercise.type === "reps"
                    ? "Breathe. Next exercise when you're ready."
                    : "Breathe. The next exercise starts by itself."}
              </p>
            </div>
          }
          main={
            clock && (
              <CircularTimer total={clock.total} remaining={clock.left} mode="rest" paused={paused} size={short ? "sm" : "md"} />
            )
          }
          actions={
            <>
              <div className="flex items-center gap-3 w-full px-4 py-3 bg-surface-raised border-hairline border-border rounded-lg">
                {step.next.exercise.exercise.images.length > 0 ? (
                  <ExerciseImage srcs={step.next.exercise.exercise.images.map(api.mediaUrl.bind(api))} alt="" />
                ) : (
                  <Icon name={step.next.exercise.exercise.category} size={24} className={cat.text} />
                )}
                <div className="min-w-0">
                  <small className="block text-caption text-ink-muted">Next</small>
                  <b className="text-body-strong tabular-nums">
                    {step.next.exercise.exercise.name}
                    {step.next.setCount > 1 && ` · set ${step.next.setIndex + 1}/${step.next.setCount}`} · {workTarget(step.next)}
                  </b>
                </div>
              </div>
              <SessionButton label="Skip rest" icon="skip" variant="secondary" onClick={next} />
            </>
          }
        />
      ) : step.exercise.type === "time" ? (
        <Stage
          twoCol={sideBySide}
          heading={<ExerciseHeading step={step} subtitle={`Time · ${step.exercise.duration_seconds ?? 0}s`} />}
          picture={hasPicture(step) ? <HowToPicture step={step} framed={!sideBySide} /> : undefined}
          actionsBesideMain={short}
          main={
            clock && (
              <CircularTimer
                total={clock.total}
                remaining={clock.left}
                mode={clock.ready ? "ready" : "work"}
                paused={paused}
                size={short || (!sideBySide && hasPicture(step)) ? "sm" : "md"}
                nextLabel={paused ? "Tap resume to go on" : clock.ready ? "Starts in a moment" : "Moves on by itself"}
              />
            )
          }
          actions={
            <div
              className={
                sideBySide && short ? "grid grid-cols-2 gap-4" : `flex items-center justify-center gap-4 ${sideBySide ? "" : "pb-4"}`
              }
            >
              <IconButton icon="retry" variant="outline" session aria-label="Restart exercise" onClick={restart} />
              {paused ? (
                <IconButton icon="play" variant="outline" session aria-label="Resume" onClick={resume} />
              ) : (
                <IconButton icon="pause" variant="outline" session aria-label="Pause" onClick={pause} />
              )}
              <IconButton icon="skip" variant="outline" session aria-label="Skip exercise" onClick={next} />
            </div>
          }
        />
      ) : (
        <Stage
          twoCol={sideBySide}
          heading={
            <ExerciseHeading
              step={step}
              subtitle={
                waiting
                  ? "Rest finished"
                  : idx < steps.length - 1 && step.setIndex === step.setCount - 1 && (step.exercise.rest_after_seconds ?? 0) > 0
                    ? `Reps · rest ${step.exercise.rest_after_seconds}s after`
                    : "Reps"
              }
            />
          }
          picture={hasPicture(step) ? <HowToPicture step={step} framed={!sideBySide} /> : undefined}
          main={
            <div className="text-center">
              <b className={`block tabular-nums ${short ? "text-num-hero" : "text-num-timer"}`}>{step.exercise.reps ?? 0}</b>
              <span className={`text-ink-muted ${short ? "text-heading" : "text-title"}`}>
                {waiting && step.setCount > 1 ? `reps · set ${step.setIndex + 1}` : "reps"}
              </span>
            </div>
          }
          actions={
            waiting ? (
              <SessionButton
                label={step.setIndex > 0 ? "Start next set" : "Start"}
                icon="play"
                onClick={() => setWaiting(false)}
              />
            ) : (
              <SessionButton label="Done" icon="check" onClick={next} />
            )
          }
        />
      )}

      <ConfirmDialog
        open={quitOpen}
        session
        title="End this workout?"
        body="This set won't be logged. You can start it again any time."
        confirmLabel="End workout"
        cancelLabel="Keep going"
        onConfirm={() => router.push("/sets")}
        onCancel={cancelQuit}
      />
    </main>
  );
}

const hasPicture = (step: WorkStep) => step.exercise.exercise.images.length > 0;

/** Two columns: landscape phones (short) and landscape tablets/laptops/desktops (wide). Comma = or. */
const TWO_COL_QUERY = "(orientation: landscape) and (max-height: 600px), (orientation: landscape) and (min-width: 768px)";
const SHORT_QUERY = "(max-height: 600px)";

/** Keeps controls clear of the notch and the home indicator (viewport-fit=cover). */
const SAFE_AREA = {
  paddingLeft: "max(var(--space-4), env(safe-area-inset-left))",
  paddingRight: "max(var(--space-4), env(safe-area-inset-right))",
  paddingBottom: "max(var(--space-4), env(safe-area-inset-bottom))",
} as const;

/**
 * One session state's layout.
 * Tall screens: heading, picture, main (timer or reps), actions, top to bottom.
 * Two columns (landscape): picture (or main) on the left, everything else on the right.
 */
function Stage({
  twoCol,
  heading,
  picture,
  main,
  actions,
  actionsBesideMain = false,
}: {
  twoCol: boolean;
  heading: React.ReactNode;
  picture?: React.ReactNode;
  main: React.ReactNode;
  actions: React.ReactNode;
  /** Two columns only: put the actions next to the main block (time controls beside the ring on short screens). */
  actionsBesideMain?: boolean;
}) {
  if (!twoCol) {
    return (
      <>
        {heading}
        {picture}
        <div className={picture ? "grid place-items-center" : "flex-1 grid place-items-center"}>{main}</div>
        {actions}
      </>
    );
  }

  const right = picture ? (
    actionsBesideMain ? (
      <div className="flex items-center justify-center gap-4">
        {main}
        {actions}
      </div>
    ) : (
      <>
        <div className="grid place-items-center">{main}</div>
        {actions}
      </>
    )
  ) : (
    actions
  );

  return (
    <div className="flex-1 min-h-0 grid grid-cols-2 gap-4">
      <div className="flex flex-col items-center justify-center min-h-0">{picture ?? main}</div>
      {/* my-auto centres when there's room and starts at the top when there isn't (justify-center would clip). */}
      <div className="flex flex-col min-h-0 overflow-y-auto scrollbar-none">
        <div className="my-auto flex flex-col gap-2">
          {heading}
          {right}
        </div>
      </div>
    </div>
  );
}

/** The how-to picture, shown right away. It takes the space left over (at least 160px) and never pushes the controls. */
function HowToPicture({ step, framed }: { step: WorkStep; framed: boolean }) {
  const ex = step.exercise.exercise;
  return (
    // framed: a muted box in the one-column layout. In two columns the column is tall, so the box would be mostly empty bars.
    <div className={`relative flex-1 w-full min-h-timer-ring-sm ${framed ? "rounded-lg bg-surface-muted overflow-hidden" : ""}`}>
      <ExerciseImage size="fill" srcs={ex.images.map(api.mediaUrl.bind(api))} alt={`How to do ${ex.name}`} />
    </div>
  );
}

function ExerciseHeading({ step, subtitle }: { step: WorkStep; subtitle: string }) {
  const ex = step.exercise.exercise;
  return (
    <div className="text-center">
      <h1 className="text-title-lg">{ex.name}</h1>
      <p className="text-ink-muted tabular-nums">{subtitle}</p>
      {step.exercise.notes && <p className="mt-1 text-small text-ink-muted">{step.exercise.notes}</p>}
    </div>
  );
}
