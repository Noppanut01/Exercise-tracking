import "server-only";
import type { Exercise, ExerciseCategory } from "@/types";
import { isUniqueViolation, one, q, type Queryable } from "./db";
import { fail } from "./http";
import { deleteMedia } from "./media";

export const CATEGORIES = ["strength", "cardio", "flexibility", "sports", "other"] as const;

type Row = {
  id: string;
  name: string;
  category: ExerciseCategory;
  description: string | null;
  image_files: string[];
  image_source: string | null;
  created_at: Date;
  set_count: number;
};

/** SELECT list for an exercise, with how many distinct sets use it. */
export const EXERCISE_COLUMNS = `
  e.id, e.name, e.category, e.description, e.image_files, e.image_source, e.created_at,
  (SELECT count(DISTINCT se.set_id)::int FROM set_exercises se WHERE se.exercise_id = e.id) AS set_count`;

export function toExercise(r: Row): Exercise {
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    description: r.description ?? undefined,
    created_at: new Date(r.created_at).toISOString(),
    set_count: r.set_count ?? 0,
    images: r.image_files ?? [],
    image_source: r.image_source,
  };
}

export async function listExercises(category?: string): Promise<Exercise[]> {
  const rows = category
    ? await q<Row>(`SELECT ${EXERCISE_COLUMNS} FROM exercises e WHERE e.category = $1 ORDER BY e.name`, [category])
    : await q<Row>(`SELECT ${EXERCISE_COLUMNS} FROM exercises e ORDER BY e.name`);
  return rows.map(toExercise);
}

export async function getExercise(id: string, client?: Queryable): Promise<Exercise> {
  const row = await one<Row>(`SELECT ${EXERCISE_COLUMNS} FROM exercises e WHERE e.id = $1`, [id], client);
  if (!row) fail(404, "Exercise not found");
  return toExercise(row!);
}

export async function createExercise(data: { name: string; category: string; description?: string | null }): Promise<Exercise> {
  try {
    const row = await one<{ id: string }>(
      `INSERT INTO exercises (name, category, description) VALUES ($1, $2, $3) RETURNING id`,
      [data.name, data.category, data.description ?? null]
    );
    return getExercise(row!.id);
  } catch (e) {
    if (isUniqueViolation(e)) fail(409, `Exercise with name '${data.name}' already exists`);
    throw e;
  }
}

export async function updateExercise(
  id: string,
  data: { name?: string; category?: string; description?: string | null }
): Promise<Exercise> {
  await getExercise(id);
  try {
    await q(
      `UPDATE exercises SET
         name = COALESCE($2, name),
         category = COALESCE($3, category),
         description = CASE WHEN $4::boolean THEN $5 ELSE description END
       WHERE id = $1`,
      [id, data.name ?? null, data.category ?? null, data.description !== undefined, data.description ?? null]
    );
  } catch (e) {
    if (isUniqueViolation(e)) fail(409, `Exercise with name '${data.name}' already exists`);
    throw e;
  }
  return getExercise(id);
}

export async function deleteExercise(id: string): Promise<void> {
  const ex = await getExercise(id);
  await q(`DELETE FROM exercises WHERE id = $1`, [id]);
  await deleteMedia(ex.images);
}

/** Replace an exercise's pictures; old files are removed after the row is updated. */
export async function replaceImages(id: string, files: string[], source: string | null): Promise<Exercise> {
  const before = await getExercise(id);
  await q(`UPDATE exercises SET image_files = $2::jsonb, image_source = $3 WHERE id = $1`, [
    id,
    JSON.stringify(files),
    files.length ? source : null,
  ]);
  await deleteMedia(before.images.filter((f) => !files.includes(f)));
  return getExercise(id);
}
