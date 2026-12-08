import "server-only";
import type { PoolClient } from "pg";
import type { ExerciseCategory, SetExercise, WorkoutSet, WorkoutSetSummary } from "@/types";
import { isUniqueViolation, one, q, tx } from "./db";
import { EXERCISE_COLUMNS, toExercise } from "./exercises";
import { fail, int, oneOf, str } from "./http";

/** design-system SetCard: reps count at about 3 s each. */
const SECONDS_PER_REP = 3;

type SetRow = { id: string; name: string; description: string | null; created_at: Date; updated_at: Date };
type SeRow = {
  id: string;
  set_id: string;
  exercise_id: string;
  order: number;
  type: "reps" | "time";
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
  rest_seconds: number | null;
  rest_after_seconds: number | null;
  notes: string | null;
};

/** Work + rest between sets + rest before the next exercise (not after the last). */
export function estimateSeconds(items: SeRow[]): number {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  let total = 0;
  sorted.forEach((se, i) => {
    if (se.type === "reps") {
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

const iso = (d: Date) => new Date(d).toISOString();

export async function listSets(): Promise<WorkoutSetSummary[]> {
  const [sets, items, done] = await Promise.all([
    q<SetRow>(`SELECT * FROM sets ORDER BY name`),
    q<SeRow & { category: ExerciseCategory }>(
      `SELECT se.*, e.category FROM set_exercises se JOIN exercises e ON e.id = se.exercise_id ORDER BY se."order"`
    ),
    q<{ set_id: string; n: number }>(`SELECT set_id, count(*)::int AS n FROM workout_log_sets GROUP BY set_id`),
  ]);
  const timesDone = new Map(done.map((d) => [d.set_id, d.n]));
  return sets.map((s) => {
    const mine = items.filter((i) => i.set_id === s.id);
    const categories: ExerciseCategory[] = [];
    for (const i of mine) if (!categories.includes(i.category)) categories.push(i.category);
    return {
      id: s.id,
      name: s.name,
      description: s.description ?? undefined,
      created_at: iso(s.created_at),
      updated_at: iso(s.updated_at),
      exercise_count: mine.length,
      est_seconds: estimateSeconds(mine),
      times_done: timesDone.get(s.id) ?? 0,
      categories,
    };
  });
}

export async function getSet(id: string, client?: PoolClient): Promise<WorkoutSet> {
  const s = await one<SetRow>(`SELECT * FROM sets WHERE id = $1`, [id], client);
  if (!s) fail(404, "Set not found");
  const rows = await q<SeRow & { ex: Record<string, unknown> }>(
    `SELECT se.*, row_to_json(x) AS ex
       FROM set_exercises se
       JOIN LATERAL (SELECT ${EXERCISE_COLUMNS} FROM exercises e WHERE e.id = se.exercise_id) x ON true
      WHERE se.set_id = $1
      ORDER BY se."order"`,
    [id],
    client
  );
  const exercises: SetExercise[] = rows.map((r) => ({
    id: r.id,
    exercise_id: r.exercise_id,
    order: r.order,
    type: r.type,
    reps: r.reps ?? undefined,
    sets: r.sets ?? undefined,
    duration_seconds: r.duration_seconds ?? undefined,
    rest_seconds: r.rest_seconds ?? undefined,
    rest_after_seconds: r.rest_after_seconds ?? undefined,
    notes: r.notes ?? undefined,
    exercise: toExercise(r.ex as Parameters<typeof toExercise>[0]),
  }));
  return {
    id: s!.id,
    name: s!.name,
    description: s!.description ?? undefined,
    created_at: iso(s!.created_at),
    updated_at: iso(s!.updated_at),
    exercises,
  };
}

/** Validate one set exercise (the old SetExerciseBase rules). Omitted rests default to 60 s. */
export function parseSetExercise(o: Record<string, unknown>): SetExerciseInput {
  const pos = (k: string) => int(o, k, { min: 1 });
  const rest = (k: string) => {
    const v = int(o, k, { min: 0 });
    return v === undefined ? 60 : v;
  };
  return {
    exercise_id: str(o, "exercise_id", { required: true })!,
    order: (int(o, "order") as number | undefined) ?? 0,
    type: oneOf(o, "type", ["reps", "time"] as const)!,
    reps: pos("reps") ?? null,
    sets: pos("sets") ?? null,
    duration_seconds: pos("duration_seconds") ?? null,
    rest_seconds: rest("rest_seconds"),
    rest_after_seconds: rest("rest_after_seconds"),
    notes: str(o, "notes") ?? null,
  };
}

async function writeExercises(client: PoolClient, setId: string, items: SetExerciseInput[]) {
  const ids = [...new Set(items.map((i) => i.exercise_id))];
  if (ids.length) {
    const found = await q<{ n: number }>(`SELECT count(*)::int AS n FROM exercises WHERE id = ANY($1)`, [ids], client);
    if (found[0].n !== ids.length) fail(404, "One or more exercises not found");
  }
  await q(`DELETE FROM set_exercises WHERE set_id = $1`, [setId], client);
  for (const i of items) {
    await q(
      `INSERT INTO set_exercises (set_id, exercise_id, "order", type, reps, sets, duration_seconds, rest_seconds, rest_after_seconds, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [setId, i.exercise_id, i.order, i.type, i.reps, i.sets, i.duration_seconds, i.rest_seconds, i.rest_after_seconds, i.notes],
      client
    );
  }
}

export async function createSet(data: { name: string; description?: string | null; exercises: SetExerciseInput[] }) {
  try {
    return await tx(async (c) => {
      const row = await one<{ id: string }>(`INSERT INTO sets (name, description) VALUES ($1, $2) RETURNING id`, [data.name, data.description ?? null], c);
      await writeExercises(c, row!.id, data.exercises);
      return getSet(row!.id, c);
    });
  } catch (e) {
    if (isUniqueViolation(e)) fail(409, `Set with name '${data.name}' already exists`);
    throw e;
  }
}

export async function updateSet(id: string, data: { name?: string; description?: string; exercises?: SetExerciseInput[] }) {
  try {
    return await tx(async (c) => {
      const existing = await one(`SELECT id FROM sets WHERE id = $1`, [id], c);
      if (!existing) fail(404, "Set not found");
      await q(
        `UPDATE sets SET name = COALESCE($2, name), description = COALESCE($3, description), updated_at = now() WHERE id = $1`,
        [id, data.name ?? null, data.description ?? null],
        c
      );
      if (data.exercises) await writeExercises(c, id, data.exercises);
      return getSet(id, c);
    });
  } catch (e) {
    if (isUniqueViolation(e)) fail(409, `Set with name '${data.name}' already exists`);
    throw e;
  }
}

export async function deleteSet(id: string) {
  const rows = await q(`DELETE FROM sets WHERE id = $1 RETURNING id`, [id]);
  if (!rows.length) fail(404, "Set not found");
}
