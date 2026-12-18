import type { ExerciseCategory, SetExercise, WorkoutSet, WorkoutSetSummary } from "@/types";
import { all, fromEnum, isoTime, one, run, toEnum, tx } from "./db";
import { EXERCISE_COLUMNS, toExercise, type ExerciseRow } from "./exercises";
import { fail, int, oneOf, str } from "./http";

/** design-system SetCard: reps count at about 3 s each. */
const SECONDS_PER_REP = 3;

type SetRow = { id: string; name: string; description: string | null; created_at: string; updated_at: string };
type SeRow = {
  id: string;
  set_id: string;
  exercise_id: string;
  order: number;
  type: string;
  reps: number | null;
  sets: number | null;
  duration_seconds: number | null;
  rest_seconds: number | null;
  rest_after_seconds: number | null;
  notes: string | null;
};

export type SetExerciseInput = {
  exercise_id: string;
  order: number;
  type: "reps" | "time";
  reps: number | null;
  sets: number | null;
  duration_seconds: number | null;
  rest_seconds: number;
  rest_after_seconds: number;
  notes: string | null;
};

/** Work + rest between sets + rest before the next exercise (not after the last). */
export function estimateSeconds(items: SeRow[]): number {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  let total = 0;
  sorted.forEach((se, i) => {
    if (se.type === "REPS") {
      const n = se.sets || 1;
      total += n * (se.reps || 0) * SECONDS_PER_REP;
      total += Math.max(n - 1, 0) * (se.rest_seconds || 0);
    } else {
      total += se.duration_seconds || 0;
    }
    if (i < sorted.length - 1) total += se.rest_after_seconds || 0;
  });
  return total;
}

// Ties in "order" keep insertion order (rowid), as the ORM's relationship did.
const SE_ORDER = `se."order", se.rowid`;

export function listSets(): WorkoutSetSummary[] {
  const sets = all<SetRow>(`SELECT * FROM sets ORDER BY name`);
  const items = all<SeRow & { category: string | null }>(
    `SELECT se.*, e.category FROM set_exercises se LEFT JOIN exercises e ON e.id = se.exercise_id ORDER BY ${SE_ORDER}`
  );
  const done = all<{ set_id: string; n: number }>(`SELECT set_id, count(*) AS n FROM workout_log_sets GROUP BY set_id`);
  const timesDone = new Map(done.map((d) => [d.set_id, d.n]));
  return sets.map((s) => {
    const mine = items.filter((i) => i.set_id === s.id);
    const categories: ExerciseCategory[] = [];
    for (const i of mine) {
      const c = i.category && (fromEnum(i.category) as ExerciseCategory);
      if (c && !categories.includes(c)) categories.push(c);
    }
    return {
      id: s.id,
      name: s.name,
      description: s.description as string | undefined,
      created_at: isoTime(s.created_at),
      updated_at: isoTime(s.updated_at),
      exercise_count: mine.length,
      est_seconds: estimateSeconds(mine),
      times_done: timesDone.get(s.id) ?? 0,
      categories,
    };
  });
}

export function getSet(id: string): WorkoutSet {
  const s = one<SetRow>(`SELECT * FROM sets WHERE id = ?`, id);
  if (!s) fail(404, "Set not found");
  const rows = all<SeRow>(`SELECT se.* FROM set_exercises se WHERE se.set_id = ? ORDER BY ${SE_ORDER}`, id);
  const ids = [...new Set(rows.map((r) => r.exercise_id))];
  const exercises = new Map(
    all<ExerciseRow>(`SELECT ${EXERCISE_COLUMNS} FROM exercises e WHERE e.id IN (${ids.map(() => "?").join(",") || "NULL"})`, ...ids).map(
      (e) => [e.id, toExercise(e)]
    )
  );
  const items: SetExercise[] = rows
    .filter((r) => exercises.has(r.exercise_id))
    .map((r) => ({
      id: r.id,
      exercise_id: r.exercise_id,
      order: r.order,
      type: fromEnum(r.type) as SetExercise["type"],
      reps: r.reps as number | undefined,
      sets: r.sets as number | undefined,
      duration_seconds: r.duration_seconds as number | undefined,
      rest_seconds: r.rest_seconds as number | undefined,
      rest_after_seconds: r.rest_after_seconds as number | undefined,
      notes: r.notes as string | undefined,
      exercise: exercises.get(r.exercise_id)!,
    }));
  return {
    id: s!.id,
    name: s!.name,
    description: s!.description as string | undefined,
    created_at: isoTime(s!.created_at),
    updated_at: isoTime(s!.updated_at),
    exercises: items,
  };
}

/** Validate one set exercise (the old SetExerciseBase rules). A missing or null rest becomes 60 s, as the column default did. */
export function parseSetExercise(o: Record<string, unknown>): SetExerciseInput {
  const pos = (k: string) => int(o, k, { min: 1 }) ?? null;
  const rest = (k: string) => int(o, k, { min: 0 }) ?? 60;
  return {
    exercise_id: str(o, "exercise_id", { required: true })!,
    order: int(o, "order") ?? 0,
    type: oneOf(o, "type", ["reps", "time"] as const)!,
    reps: pos("reps"),
    sets: pos("sets"),
    duration_seconds: pos("duration_seconds"),
    rest_seconds: rest("rest_seconds"),
    rest_after_seconds: rest("rest_after_seconds"),
    notes: str(o, "notes") ?? null,
  };
}

function writeExercises(setId: string, items: SetExerciseInput[]) {
  const ids = [...new Set(items.map((i) => i.exercise_id))];
  if (ids.length) {
    const found = one<{ n: number }>(`SELECT count(*) AS n FROM exercises WHERE id IN (${ids.map(() => "?").join(",")})`, ...ids);
    if (found!.n !== ids.length) fail(404, "One or more exercises not found");
  }
  run(`DELETE FROM set_exercises WHERE set_id = ?`, setId);
  for (const i of items) {
    run(
      `INSERT INTO set_exercises (id, set_id, exercise_id, "order", type, reps, sets, duration_seconds, rest_seconds, rest_after_seconds, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      crypto.randomUUID(),
      setId,
      i.exercise_id,
      i.order,
      toEnum(i.type),
      i.reps,
      i.sets,
      i.duration_seconds,
      i.rest_seconds,
      i.rest_after_seconds,
      i.notes
    );
  }
}

const nameTaken = (name: string) => !!one(`SELECT id FROM sets WHERE name = ?`, name);

export function createSet(data: { name: string; description?: string | null; exercises: SetExerciseInput[] }): WorkoutSet {
  const id = crypto.randomUUID();
  tx(() => {
    if (nameTaken(data.name)) fail(409, `Set with name '${data.name}' already exists`);
    run(`INSERT INTO sets (id, name, description) VALUES (?, ?, ?)`, id, data.name, data.description);
    writeExercises(id, data.exercises);
  });
  return getSet(id);
}

/**
 * Partial update; `exercises` replaces the whole list. updated_at moves only when the name or
 * description really changes (the ORM's onupdate fired only for a changed row).
 */
export function updateSet(id: string, data: { name?: string; description?: string; exercises?: SetExerciseInput[] }): WorkoutSet {
  tx(() => {
    const s = one<SetRow>(`SELECT * FROM sets WHERE id = ?`, id);
    if (!s) fail(404, "Set not found");
    if (data.name && data.name !== s!.name && nameTaken(data.name)) fail(409, `Set with name '${data.name}' already exists`);
    const name = data.name ?? s!.name;
    const description = data.description ?? s!.description;
    if (name !== s!.name || description !== s!.description) {
      run(`UPDATE sets SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, name, description, id);
    }
    if (data.exercises) writeExercises(id, data.exercises);
  });
  return getSet(id);
}

/** Also deletes its rows in the set and in past days' logs (the ORM cascade did this). */
export function deleteSet(id: string) {
  tx(() => {
    if (!one(`SELECT id FROM sets WHERE id = ?`, id)) fail(404, "Set not found");
    run(`DELETE FROM set_exercises WHERE set_id = ?`, id);
    run(`DELETE FROM workout_log_sets WHERE set_id = ?`, id);
    run(`DELETE FROM sets WHERE id = ?`, id);
  });
}
