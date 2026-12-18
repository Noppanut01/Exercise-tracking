import type { Exercise } from "@/types";
import { all, fromEnum, isoTime, one, run, toEnum, tx } from "./db";
import { fail } from "./http";
import { deleteMedia } from "./media";

export const CATEGORIES = ["strength", "cardio", "flexibility", "sports", "other"] as const;

export type ExerciseRow = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  image_files: string | null;
  image_source: string | null;
  created_at: string;
  set_count: number;
};

/** SELECT list for an exercise, with how many distinct sets use it. */
export const EXERCISE_COLUMNS = `
  e.id, e.name, e.category, e.description, e.image_files, e.image_source, e.created_at,
  (SELECT count(DISTINCT se.set_id) FROM set_exercises se WHERE se.exercise_id = e.id) AS set_count`;

/** Same JSON the FastAPI Exercise schema produced (nulls included). */
export function toExercise(r: ExerciseRow): Exercise {
  return {
    id: r.id,
    name: r.name,
    category: fromEnum(r.category) as Exercise["category"],
    description: r.description as string | undefined,
    created_at: isoTime(r.created_at),
    set_count: r.set_count ?? 0,
    images: r.image_files ? (JSON.parse(r.image_files) as string[]) : [],
    image_source: r.image_source,
  };
}

export async function listExercises(category?: string): Promise<Exercise[]> {
  const rows = category
    ? await all<ExerciseRow>(`SELECT ${EXERCISE_COLUMNS} FROM exercises e WHERE e.category = ? ORDER BY e.name`, toEnum(category))
    : await all<ExerciseRow>(`SELECT ${EXERCISE_COLUMNS} FROM exercises e ORDER BY e.name`);
  return rows.map(toExercise);
}

export async function getExercise(id: string): Promise<Exercise> {
  const row = await one<ExerciseRow>(`SELECT ${EXERCISE_COLUMNS} FROM exercises e WHERE e.id = ?`, id);
  if (!row) fail(404, "Exercise not found");
  return toExercise(row!);
}

const nameTaken = async (name: string) => !!(await one(`SELECT id FROM exercises WHERE name = ?`, name));

export async function createExercise(data: { name: string; category: string; description?: string | null }): Promise<Exercise> {
  const id = crypto.randomUUID();
  await tx(async () => {
    if (await nameTaken(data.name)) fail(409, `Exercise with name '${data.name}' already exists`);
    await run(`INSERT INTO exercises (id, name, category, description) VALUES (?, ?, ?, ?)`, id, data.name, toEnum(data.category), data.description);
  });
  return await getExercise(id);
}

/** Fields left out stay as they are; `description: null` clears it. */
export async function updateExercise(id: string, data: { name?: string; category?: string; description?: string | null }): Promise<Exercise> {
  await tx(async () => {
    const ex = await getExercise(id);
    if (data.name && data.name !== ex.name && await nameTaken(data.name)) fail(409, `Exercise with name '${data.name}' already exists`);
    if (data.name) await run(`UPDATE exercises SET name = ? WHERE id = ?`, data.name, id);
    if (data.category) await run(`UPDATE exercises SET category = ? WHERE id = ?`, toEnum(data.category), id);
    if (data.description !== undefined) await run(`UPDATE exercises SET description = ? WHERE id = ?`, data.description, id);
  });
  return await getExercise(id);
}

/**
 * Also removes it from every set (the ORM cascade did this); hand-logged activities keep
 * their copied name and lose the link (ON DELETE SET NULL).
 */
export async function deleteExercise(id: string): Promise<void> {
  const ex = await tx(async () => {
    const ex = await getExercise(id);
    await run(`DELETE FROM set_exercises WHERE exercise_id = ?`, id);
    await run(`UPDATE activities SET exercise_id = NULL WHERE exercise_id = ?`, id);
    await run(`DELETE FROM exercises WHERE id = ?`, id);
    return ex;
  });
  await deleteMedia(ex.images);
}

/** Replace an exercise's pictures; old files are removed after the row is updated. */
export async function replaceImages(id: string, files: string[], source: string | null): Promise<Exercise> {
  const before = await getExercise(id);
  await run(
    `UPDATE exercises SET image_files = ?, image_source = ? WHERE id = ?`,
    files.length ? JSON.stringify(files) : null,
    files.length ? source : null,
    id
  );
  await deleteMedia(before.images.filter((f) => !files.includes(f)));
  return await getExercise(id);
}
