import type { SetExercise } from "@/types";

/**
 * A workout set flattened into the steps of a session.
 * - reps exercise: one `work` per set, a `rest` (rest_seconds) between sets
 * - time exercise: one `work` (duration_seconds)
 * - `rest` (rest_after_seconds) before the next exercise, never after the last
 * Rests of 0 seconds are dropped.
 */
export type WorkStep = {
  kind: "work";
  exIndex: number;
  exercise: SetExercise;
  /** 0-based set number within the exercise (always 0 for time). */
  setIndex: number;
  setCount: number;
};

export type RestStep = {
  kind: "rest";
  exIndex: number;
  seconds: number;
  /** true = between two sets of the same exercise. */
  betweenSets: boolean;
  /** The work step that follows. */
  next: WorkStep;
};

export type Step = WorkStep | RestStep;

export function buildSteps(exercises: SetExercise[]): Step[] {
  const ordered = [...exercises].sort((a, b) => a.order - b.order);
  const works: (WorkStep | { rest: number; betweenSets: boolean; exIndex: number })[] = [];

  ordered.forEach((ex, exIndex) => {
    const isLast = exIndex === ordered.length - 1;
    if (ex.type === "reps") {
      const setCount = Math.max(1, ex.sets ?? 1);
      for (let s = 0; s < setCount; s++) {
        works.push({ kind: "work", exIndex, exercise: ex, setIndex: s, setCount });
        if (s < setCount - 1) works.push({ rest: ex.rest_seconds ?? 0, betweenSets: true, exIndex });
      }
    } else {
      works.push({ kind: "work", exIndex, exercise: ex, setIndex: 0, setCount: 1 });
    }
    if (!isLast) works.push({ rest: ex.rest_after_seconds ?? 0, betweenSets: false, exIndex });
  });

  const steps: Step[] = [];
  works.forEach((w, i) => {
    if ("kind" in w) {
      steps.push(w);
      return;
    }
    const next = works.slice(i + 1).find((x): x is WorkStep => "kind" in x);
    if (w.rest > 0 && next) steps.push({ kind: "rest", exIndex: w.exIndex, seconds: w.rest, betweenSets: w.betweenSets, next });
  });
  return steps;
}

/** "20 reps" / "40s" for a work step. */
export function workTarget(step: WorkStep) {
  return step.exercise.type === "reps" ? `${step.exercise.reps ?? 0} reps` : `${step.exercise.duration_seconds ?? 0}s`;
}
