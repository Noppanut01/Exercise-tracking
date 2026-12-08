import "server-only";
import type { PoolClient } from "pg";
import type { Activity, WorkoutLog, WorkoutStats } from "@/types";
import { addDays, startOfWeek, today } from "./clock";
import { one, q, tx, type Queryable } from "./db";
import { fail } from "./http";

type LogRow = { id: string; date: string; is_rest_day: boolean; rest_day_note: string | null; created_at: Date };
type LogSetRow = { id: string; log_id: string; set_id: string; set_name: string; completed_at: Date; notes: string | null };
type ActivityRow = Omit<Activity, "created_at"> & { log_id: string; created_at: Date };

const LOG_COLUMNS = `id, date::text AS date, is_rest_day, rest_day_note, created_at`;

/** Attach completed sets and activities to log rows (two queries for any number of logs). */
async function hydrate(logs: LogRow[], client?: Queryable): Promise<WorkoutLog[]> {
  if (!logs.length) return [];
  const ids = logs.map((l) => l.id);
  const [sets, acts] = await Promise.all([
    q<LogSetRow>(
      `SELECT ls.id, ls.log_id, ls.set_id, s.name AS set_name, ls.completed_at, ls.notes
         FROM workout_log_sets ls JOIN sets s ON s.id = ls.set_id
        WHERE ls.log_id = ANY($1) ORDER BY ls.completed_at, ls.id`,
      [ids],
      client
    ),
    q<ActivityRow>(`SELECT * FROM activities WHERE log_id = ANY($1) ORDER BY created_at, id`, [ids], client),
  ]);
  return logs.map((l) => ({
    id: l.id,
    date: l.date,
    is_rest_day: l.is_rest_day,
    rest_day_note: l.rest_day_note ?? undefined,
    created_at: new Date(l.created_at).toISOString(),
    completed_sets: sets
      .filter((s) => s.log_id === l.id)
      .map((s) => ({ id: s.id, set_id: s.set_id, set_name: s.set_name, completed_at: new Date(s.completed_at).toISOString(), notes: s.notes ?? undefined })),
    activities: acts
      .filter((a) => a.log_id === l.id)
      .map(({ log_id: _drop, ...a }) => ({ ...a, created_at: new Date(a.created_at).toISOString() })),
  }));
}

export async function listLogs(opts: { start?: string; end?: string; limit?: number }): Promise<WorkoutLog[]> {
  const rows = await q<LogRow>(
    `SELECT ${LOG_COLUMNS} FROM workout_logs
      WHERE ($1::date IS NULL OR date >= $1::date) AND ($2::date IS NULL OR date <= $2::date)
      ORDER BY date DESC LIMIT $3`,
    [opts.start ?? null, opts.end ?? null, opts.limit ?? 30]
  );
  return hydrate(rows);
}

async function findLog(date: string, client?: Queryable) {
  return one<LogRow>(`SELECT ${LOG_COLUMNS} FROM workout_logs WHERE date = $1::date`, [date], client);
}

export async function getLog(date: string, client?: Queryable): Promise<WorkoutLog> {
  const row = await findLog(date, client);
  if (!row) fail(404, "No log found for this date");
  return (await hydrate([row!], client))[0];
}

type SetEntry = { set_id: string; notes?: string | null };

async function writeLogSets(c: PoolClient, logId: string, entries: SetEntry[]) {
  const ids = [...new Set(entries.map((e) => e.set_id))];
  if (ids.length) {
    const found = await q<{ n: number }>(`SELECT count(*)::int AS n FROM sets WHERE id = ANY($1)`, [ids], c);
    if (found[0].n !== ids.length) fail(404, "One or more sets not found");
  }
  await q(`DELETE FROM workout_log_sets WHERE log_id = $1`, [logId], c);
  // Small offsets keep the list order stable (completed_at drives it).
  for (const [i, e] of entries.entries()) {
    await q(
      `INSERT INTO workout_log_sets (log_id, set_id, notes, completed_at) VALUES ($1, $2, $3, now() + ($4 || ' milliseconds')::interval)`,
      [logId, e.set_id, e.notes ?? null, String(i)],
      c
    );
  }
}

export async function createLog(data: { date: string; is_rest_day: boolean; rest_day_note?: string | null; completed_sets: SetEntry[] }) {
  return tx(async (c) => {
    if (await findLog(data.date, c)) fail(409, `Log for ${data.date} already exists. Use PUT to update.`);
    const row = await one<{ id: string }>(
      `INSERT INTO workout_logs (date, is_rest_day, rest_day_note) VALUES ($1::date, $2, $3) RETURNING id`,
      [data.date, data.is_rest_day, data.rest_day_note ?? null],
      c
    );
    await writeLogSets(c, row!.id, data.completed_sets);
    return getLog(data.date, c);
  });
}

export async function updateLog(date: string, data: { is_rest_day?: boolean; rest_day_note?: string; completed_sets?: SetEntry[] }) {
  return tx(async (c) => {
    const log = await findLog(date, c);
    if (!log) fail(404, "No log found for this date");
    if (data.is_rest_day !== undefined) {
      await q(`UPDATE workout_logs SET is_rest_day = $2 WHERE id = $1`, [log!.id, data.is_rest_day], c);
      // A planned rest day has no activities (the day sheet confirms this first).
      if (data.is_rest_day) await q(`DELETE FROM activities WHERE log_id = $1`, [log!.id], c);
    }
    if (data.rest_day_note !== undefined) await q(`UPDATE workout_logs SET rest_day_note = $2 WHERE id = $1`, [log!.id, data.rest_day_note], c);
    if (data.completed_sets) await writeLogSets(c, log!.id, data.completed_sets);
    return getLog(date, c);
  });
}

export async function deleteLog(date: string) {
  const rows = await q(`DELETE FROM workout_logs WHERE date = $1::date RETURNING id`, [date]);
  if (!rows.length) fail(404, "No log found for this date");
}

// ---------- Activities (logged by hand) ----------

export async function addActivity(
  date: string,
  data: { exercise_id: string; duration_minutes: number; distance_km?: number | null; notes?: string | null }
) {
  return tx(async (c) => {
    const ex = await one<{ id: string; name: string; category: string }>(`SELECT id, name, category FROM exercises WHERE id = $1`, [data.exercise_id], c);
    if (!ex) fail(404, "Exercise not found");
    let log = await findLog(date, c);
    if (!log) {
      await q(`INSERT INTO workout_logs (date, is_rest_day) VALUES ($1::date, false)`, [date], c);
      log = await findLog(date, c);
    } else if (log.is_rest_day) {
      // Doing something on a planned rest day makes it a workout day.
      await q(`UPDATE workout_logs SET is_rest_day = false WHERE id = $1`, [log.id], c);
    }
    await q(
      `INSERT INTO activities (log_id, exercise_id, exercise_name, category, duration_seconds, distance_km, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [log!.id, ex!.id, ex!.name, ex!.category, data.duration_minutes * 60, data.distance_km ?? null, data.notes?.trim() || null],
      c
    );
    return getLog(date, c);
  });
}

/** Remove an activity. If the day is left with nothing, its log goes too (null is returned). */
export async function removeActivity(date: string, activityId: string): Promise<WorkoutLog | null> {
  return tx(async (c) => {
    const log = await findLog(date, c);
    const gone = log && (await q(`DELETE FROM activities WHERE id = $1 AND log_id = $2 RETURNING id`, [activityId, log.id], c));
    if (!log || !gone || !gone.length) fail(404, "Activity not found");
    const left = await one<{ sets: number; acts: number }>(
      `SELECT (SELECT count(*)::int FROM workout_log_sets WHERE log_id = $1) AS sets,
              (SELECT count(*)::int FROM activities WHERE log_id = $1) AS acts`,
      [log!.id],
      c
    );
    if (!log!.is_rest_day && left!.sets === 0 && left!.acts === 0) {
      await q(`DELETE FROM workout_logs WHERE id = $1`, [log!.id], c);
      return null;
    }
    return getLog(date, c);
  });
}

// ---------- Streaks and stats ----------

type DayRow = { date: string; is_rest_day: boolean; sets: number; acts: number };

/** A completed set or a hand-logged activity makes a workout day (owner, 2026-11-29). */
const isWorkoutDay = (d: DayRow) => !d.is_rest_day && (d.sets > 0 || d.acts > 0);

/**
 * Lenient streaks: workout days add 1, logged rest days keep the streak without adding,
 * and any day with no log (or an empty log) breaks it. An unlogged today doesn't break it.
 */
export function calculateStreaks(days: DayRow[], todayIso: string): [number, number] {
  const byDate = new Map(days.filter((d) => d.date <= todayIso).map((d) => [d.date, d]));
  if (!byDate.size) return [0, 0];
  let longest = 0;
  let running = 0;
  let day = [...byDate.keys()].sort()[0];
  while (day <= todayIso) {
    const d = byDate.get(day);
    if (!d || (!d.is_rest_day && !isWorkoutDay(d))) {
      if (day !== todayIso) running = 0;
    } else if (isWorkoutDay(d)) {
      running += 1;
      longest = Math.max(longest, running);
    }
    day = addDays(day, 1);
  }
  return [running, longest];
}

export async function getStats(): Promise<WorkoutStats> {
  const [days, totals, mostUsed] = await Promise.all([
    q<DayRow>(
      `SELECT l.date::text AS date, l.is_rest_day,
              (SELECT count(*)::int FROM workout_log_sets s WHERE s.log_id = l.id) AS sets,
              (SELECT count(*)::int FROM activities a WHERE a.log_id = l.id) AS acts
         FROM workout_logs l ORDER BY l.date`
    ),
    one<{ log_sets: number; sets: number }>(
      `SELECT (SELECT count(*)::int FROM workout_log_sets) AS log_sets, (SELECT count(*)::int FROM sets) AS sets`
    ),
    q<{ set_name: string; count: number }>(
      `SELECT s.name AS set_name, count(ls.id)::int AS count
         FROM sets s JOIN workout_log_sets ls ON ls.set_id = s.id
        GROUP BY s.id, s.name ORDER BY count(ls.id) DESC LIMIT 5`
    ),
  ]);
  const t = today();
  const workoutDays = days.filter(isWorkoutDay);
  const [current, longest] = calculateStreaks(days, t);
  const monthStart = `${t.slice(0, 7)}-01`;
  const weekStart = startOfWeek(t);
  return {
    total_workouts: workoutDays.length,
    current_streak: current,
    longest_streak: longest,
    total_exercises: totals!.log_sets,
    total_sets: totals!.sets,
    most_used_sets: mostUsed,
    workouts_this_month: workoutDays.filter((d) => d.date >= monthStart && d.date <= t).length,
    workouts_this_week: workoutDays.filter((d) => d.date >= weekStart && d.date <= t).length,
  };
}
