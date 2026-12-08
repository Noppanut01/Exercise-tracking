import "server-only";
import type { PoolClient } from "pg";
import { one, q, tx } from "./db";
import { today } from "./clock";
import { fail } from "./http";
import { getMedia, isMediaName, listMedia, MAX_BYTES, saveMedia, sniff } from "./media";

/**
 * One JSON file with every table and every picture (base64). The same format restores
 * into an empty database, and scripts/export_sqlite_backup.py writes it from the old app.
 */
export const BACKUP_FORMAT = "workout-logger-backup";
export const BACKUP_VERSION = 1;

type Row = Record<string, unknown>;
export type Backup = {
  format: string;
  version: number;
  exported_at?: string;
  exercises: Row[];
  sets: Row[];
  set_exercises: Row[];
  workout_logs: Row[];
  workout_log_sets: Row[];
  activities: Row[];
  media: Record<string, string>;
};

export async function exportBackup(): Promise<{ filename: string; data: Backup }> {
  const [exercises, sets, setExercises, logs, logSets, activities, names] = await Promise.all([
    q(`SELECT * FROM exercises ORDER BY created_at, id`),
    q(`SELECT * FROM sets ORDER BY created_at, id`),
    q(`SELECT * FROM set_exercises ORDER BY set_id, "order", id`),
    q(`SELECT id, date::text AS date, is_rest_day, rest_day_note, created_at FROM workout_logs ORDER BY date`),
    q(`SELECT * FROM workout_log_sets ORDER BY completed_at, id`),
    q(`SELECT * FROM activities ORDER BY created_at, id`),
    listMedia(),
  ]);
  const media: Record<string, string> = {};
  for (const name of names) {
    const buf = await getMedia(name);
    if (buf) media[name] = Buffer.from(buf).toString("base64");
  }
  return {
    filename: `workout-${today()}.json`,
    data: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exported_at: new Date().toISOString(),
      exercises,
      sets,
      set_exercises: setExercises,
      workout_logs: logs,
      workout_log_sets: logSets,
      activities,
      media,
    },
  };
}

async function insertRows(c: PoolClient, table: string, cols: string[], rows: Row[] = [], casts: Record<string, string> = {}) {
  const columnList = cols.map((x) => `"${x}"`).join(", ");
  const placeholders = cols.map((col, i) => `$${i + 1}${casts[col] ?? ""}`).join(", ");
  for (const r of rows) {
    const values = cols.map((col) => (col === "image_files" ? JSON.stringify(r[col] ?? []) : r[col] ?? null));
    await c.query(`INSERT INTO ${table} (${columnList}) VALUES (${placeholders})`, values);
  }
}

/** Restore into an EMPTY database only, so a restore can never overwrite real data. */
export async function restoreBackup(b: Backup): Promise<Record<string, number>> {
  if (b?.format !== BACKUP_FORMAT || b.version !== BACKUP_VERSION) fail(422, "That isn't a Workout Logger backup file.");
  const counts = await one<{ n: string }>(
    `SELECT (SELECT count(*) FROM exercises) + (SELECT count(*) FROM sets) + (SELECT count(*) FROM workout_logs) AS n`
  );
  if (Number(counts!.n) > 0) fail(409, "Restore only works into an empty app. Nothing was changed.");

  // Pictures first: they're only referenced by name, so a failed restore just leaves them unused.
  let pictures = 0;
  for (const [name, b64] of Object.entries(b.media ?? {})) {
    if (!isMediaName(name)) continue;
    const bytes = new Uint8Array(Buffer.from(b64, "base64"));
    if (bytes.length > MAX_BYTES || !sniff(bytes)) continue;
    await saveMedia(bytes, name.split(".")[1], name);
    pictures++;
  }

  await tx(async (c) => {
    await insertRows(c, "exercises", ["id", "name", "category", "description", "image_files", "image_source", "created_at"], b.exercises, { image_files: "::jsonb" });
    await insertRows(c, "sets", ["id", "name", "description", "created_at", "updated_at"], b.sets);
    await insertRows(c, "set_exercises", ["id", "set_id", "exercise_id", "order", "type", "reps", "sets", "duration_seconds", "rest_seconds", "rest_after_seconds", "notes"], b.set_exercises);
    await insertRows(c, "workout_logs", ["id", "date", "is_rest_day", "rest_day_note", "created_at"], b.workout_logs, { date: "::date" });
    await insertRows(c, "workout_log_sets", ["id", "log_id", "set_id", "completed_at", "notes"], b.workout_log_sets);
    await insertRows(c, "activities", ["id", "log_id", "exercise_id", "exercise_name", "category", "duration_seconds", "distance_km", "notes", "created_at"], b.activities);
  });

  return {
    exercises: b.exercises?.length ?? 0,
    sets: b.sets?.length ?? 0,
    days: b.workout_logs?.length ?? 0,
    pictures,
  };
}
