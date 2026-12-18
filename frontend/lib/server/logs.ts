import type { Activity, ExerciseCategory, WorkoutLog, WorkoutStats } from "@/types";
import { addDays, startOfWeek, today } from "./clock";
import { all, fromEnum, isoTime, one, run, tx } from "./db";
import { fail } from "./http";

type LogRow = { id: string; date: string; is_rest_day: number; rest_day_note: string | null; created_at: string };
type LogSetRow = { id: string; log_id: string; set_id: string; set_name: string; completed_at: string; notes: string | null };
type ActivityRow = {
  id: string;
  log_id: string;
  exercise_id: string | null;
  exercise_name: string;
  category: string;
  duration_seconds: number;
  distance_km: number | null;
  notes: string | null;
  created_at: string;
};

const inList = (ids: string[]) => ids.map(() => "?").join(",");

/** Attach completed sets and activities to log rows (two queries for any number of logs). */
async function hydrate(logs: LogRow[]): Promise<WorkoutLog[]> {
  if (!logs.length) return [];
  const ids = logs.map((l) => l.id);
  // Same-time rows keep insertion order (rowid): a PUT writes the whole list in one instant.
  const sets = await all<LogSetRow>(
    `SELECT ls.id, ls.log_id, ls.set_id, s.name AS set_name, ls.completed_at, ls.notes
       FROM workout_log_sets ls JOIN sets s ON s.id = ls.set_id
      WHERE ls.log_id IN (${inList(ids)}) ORDER BY ls.completed_at, ls.rowid`,
    ...ids
  );
  const acts = await all<ActivityRow>(`SELECT * FROM activities WHERE log_id IN (${inList(ids)}) ORDER BY created_at, rowid`, ...ids);
  return logs.map((l) => ({
    id: l.id,
    date: l.date,
    is_rest_day: !!l.is_rest_day,
    rest_day_note: l.rest_day_note as string | undefined,
    created_at: isoTime(l.created_at),
    completed_sets: sets
      .filter((s) => s.log_id === l.id)
      .map((s) => ({ id: s.id, set_id: s.set_id, set_name: s.set_name, completed_at: isoTime(s.completed_at), notes: s.notes as string | undefined })),
    activities: acts
      .filter((a) => a.log_id === l.id)
      .map(
        (a): Activity => ({
          id: a.id,
          exercise_id: a.exercise_id,
          exercise_name: a.exercise_name,
          category: fromEnum(a.category) as ExerciseCategory,
          duration_seconds: a.duration_seconds,
          distance_km: a.distance_km,
          notes: a.notes,
          created_at: isoTime(a.created_at),
        })
      ),
  }));
}

export async function listLogs(opts: { start?: string; end?: string; limit: number }): Promise<WorkoutLog[]> {
  const rows = await all<LogRow>(
    `SELECT * FROM workout_logs WHERE (? IS NULL OR date >= ?) AND (? IS NULL OR date <= ?) ORDER BY date DESC LIMIT ?`,
    opts.start,
    opts.start,
    opts.end,
    opts.end,
    opts.limit
  );
  return await hydrate(rows);
}

const findLog = (date: string) => one<LogRow>(`SELECT * FROM workout_logs WHERE date = ?`, date);

export async function getLog(date: string): Promise<WorkoutLog> {
  const row = await findLog(date);
  if (!row) fail(404, "No log found for this date");
  return (await hydrate([row!]))[0];
}

type SetEntry = { set_id: string; notes: string | null };

async function writeLogSets(logId: string, entries: SetEntry[]) {
  const ids = [...new Set(entries.map((e) => e.set_id))];
  if (ids.length) {
    const found = await one<{ n: number }>(`SELECT count(*) AS n FROM sets WHERE id IN (${inList(ids)})`, ...ids);
    if (found!.n !== ids.length) fail(404, "One or more sets not found");
  }
  await run(`DELETE FROM workout_log_sets WHERE log_id = ?`, logId);
  for (const e of entries) {
    await run(`INSERT INTO workout_log_sets (id, log_id, set_id, notes) VALUES (?, ?, ?, ?)`, crypto.randomUUID(), logId, e.set_id, e.notes);
  }
}

export async function createLog(data: { date: string; is_rest_day: boolean; rest_day_note: string | null; completed_sets: SetEntry[] }): Promise<WorkoutLog> {
  await tx(async () => {
    if (await findLog(data.date)) fail(409, `Log for ${data.date} already exists. Use PUT to update.`);
    const id = crypto.randomUUID();
    await run(`INSERT INTO workout_logs (id, date, is_rest_day, rest_day_note) VALUES (?, ?, ?, ?)`, id, data.date, data.is_rest_day, data.rest_day_note);
    await writeLogSets(id, data.completed_sets);
  });
  return await getLog(data.date);
}

/** Partial update. completed_sets replaces the whole list; is_rest_day: true also clears activities. */
export async function updateLog(date: string, data: { is_rest_day?: boolean; rest_day_note?: string; completed_sets?: SetEntry[] }): Promise<WorkoutLog> {
  await tx(async () => {
    const log = await findLog(date);
    if (!log) fail(404, "No log found for this date");
    if (data.is_rest_day !== undefined) {
      await run(`UPDATE workout_logs SET is_rest_day = ? WHERE id = ?`, data.is_rest_day, log!.id);
      // A planned rest day has no activities (the day sheet confirms this first).
      if (data.is_rest_day) await run(`DELETE FROM activities WHERE log_id = ?`, log!.id);
    }
    if (data.rest_day_note !== undefined) await run(`UPDATE workout_logs SET rest_day_note = ? WHERE id = ?`, data.rest_day_note, log!.id);
    if (data.completed_sets) await writeLogSets(log!.id, data.completed_sets);
  });
  return await getLog(date);
}

export async function deleteLog(date: string) {
  await tx(async () => {
    const log = await findLog(date);
    if (!log) fail(404, "No log found for this date");
    await run(`DELETE FROM workout_log_sets WHERE log_id = ?`, log!.id);
    await run(`DELETE FROM activities WHERE log_id = ?`, log!.id);
    await run(`DELETE FROM workout_logs WHERE id = ?`, log!.id);
  });
}

// ---------- Activities (logged by hand) ----------

export async function addActivity(
  date: string,
  data: { exercise_id: string; duration_minutes: number; distance_km: number | null; notes: string | null }
): Promise<WorkoutLog> {
  await tx(async () => {
    const ex = await one<{ id: string; name: string; category: string }>(`SELECT id, name, category FROM exercises WHERE id = ?`, data.exercise_id);
    if (!ex) fail(404, "Exercise not found");
    let log = await findLog(date);
    if (!log) {
      await run(`INSERT INTO workout_logs (id, date, is_rest_day) VALUES (?, ?, 0)`, crypto.randomUUID(), date);
      log = await findLog(date);
    } else if (log.is_rest_day) {
      // Doing something on a planned rest day makes it a workout day.
      await run(`UPDATE workout_logs SET is_rest_day = 0 WHERE id = ?`, log.id);
    }
    await run(
      `INSERT INTO activities (id, log_id, exercise_id, exercise_name, category, duration_seconds, distance_km, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      crypto.randomUUID(),
      log!.id,
      ex!.id,
      ex!.name,
      ex!.category,
      data.duration_minutes * 60,
      data.distance_km,
      data.notes?.trim() || null
    );
  });
  return await getLog(date);
}

/** Remove an activity. If the day is left with nothing, its log goes too (null is returned). */
export async function removeActivity(date: string, activityId: string): Promise<WorkoutLog | null> {
  return tx(async () => {
    const log = await findLog(date);
    if (!log || !await run(`DELETE FROM activities WHERE id = ? AND log_id = ?`, activityId, log.id)) fail(404, "Activity not found");
    const left = (await one<{ sets: number; acts: number }>(
      `SELECT (SELECT count(*) FROM workout_log_sets WHERE log_id = ?) AS sets,
              (SELECT count(*) FROM activities WHERE log_id = ?) AS acts`,
      log!.id,
      log!.id
    ))!;
    if (!log!.is_rest_day && left.sets === 0 && left.acts === 0) {
      await run(`DELETE FROM workout_logs WHERE id = ?`, log!.id);
      return null;
    }
    return await getLog(date);
  });
}

// ---------- Streaks and stats ----------

type DayRow = { date: string; is_rest_day: number; sets: number; acts: number };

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
      // Today isn't over yet, so an unlogged today doesn't break the streak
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
  const days = await all<DayRow>(
    `SELECT l.date, l.is_rest_day,
            (SELECT count(*) FROM workout_log_sets s WHERE s.log_id = l.id) AS sets,
            (SELECT count(*) FROM activities a WHERE a.log_id = l.id) AS acts
       FROM workout_logs l ORDER BY l.date`
  );
  const totals = (await one<{ log_sets: number; sets: number }>(
    `SELECT (SELECT count(*) FROM workout_log_sets) AS log_sets, (SELECT count(*) FROM sets) AS sets`
  ))!;
  const mostUsed = (
    await all<{ set_name: string; count: number }>(
      `SELECT s.name AS set_name, count(ls.id) AS count
         FROM sets s JOIN workout_log_sets ls ON ls.set_id = s.id
        GROUP BY s.id ORDER BY count(ls.id) DESC LIMIT 5`
    )
  ).map((r) => ({ set_name: r.set_name, count: r.count }));
  const t = today();
  const workoutDays = days.filter(isWorkoutDay);
  const [current, longest] = calculateStreaks(days, t);
  const monthStart = `${t.slice(0, 7)}-01`;
  const weekStart = startOfWeek(t);
  return {
    // Misnamed since the FastAPI days: counts completed-set log entries.
    total_exercises: totals.log_sets,
    total_workouts: workoutDays.length,
    current_streak: current,
    longest_streak: longest,
    total_sets: totals.sets,
    most_used_sets: mostUsed,
    workouts_this_month: workoutDays.filter((d) => d.date >= monthStart && d.date <= t).length,
    workouts_this_week: workoutDays.filter((d) => d.date >= weekStart && d.date <= t).length,
  };
}
