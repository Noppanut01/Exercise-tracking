/**
 * The SQLite database: `$DATABASE_DIR/workout.db` (default `../data`, i.e. `<repo>/data` when run from frontend/).
 * Same file and schema the FastAPI backend used, read with Node's built-in SQLite (no native packages).
 *
 * Kept as SQLAlchemy left it: enums stored by NAME ("STRENGTH", "REPS"), timestamps as UTC
 * "YYYY-MM-DD HH:MM:SS" from CURRENT_TIMESTAMP, foreign keys not enforced (cascades are done
 * in code, as the ORM did).
 */
import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";

// Loaded at run time so the bundler never has to resolve `node:sqlite`.
const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");

export const DATABASE_DIR = path.resolve(process.env.DATABASE_DIR || "../data");
export const DB_PATH = path.join(DATABASE_DIR, "workout.db");

// The DDL SQLAlchemy's create_all() emitted, so a fresh database matches an old one.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS exercises (
	id VARCHAR NOT NULL,
	name VARCHAR(200) NOT NULL,
	category VARCHAR(11) NOT NULL,
	description TEXT,
	image_files TEXT,
	image_source VARCHAR(200),
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (id),
	UNIQUE (name)
);
CREATE TABLE IF NOT EXISTS sets (
	id VARCHAR NOT NULL,
	name VARCHAR(200) NOT NULL,
	description TEXT,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (id),
	UNIQUE (name)
);
CREATE TABLE IF NOT EXISTS workout_logs (
	id VARCHAR NOT NULL,
	date DATE NOT NULL,
	is_rest_day BOOLEAN NOT NULL,
	rest_day_note TEXT,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (id),
	UNIQUE (date)
);
CREATE TABLE IF NOT EXISTS set_exercises (
	id VARCHAR NOT NULL,
	set_id VARCHAR NOT NULL,
	exercise_id VARCHAR NOT NULL,
	"order" INTEGER NOT NULL,
	type VARCHAR(4) NOT NULL,
	reps INTEGER,
	sets INTEGER,
	duration_seconds INTEGER,
	rest_seconds INTEGER,
	rest_after_seconds INTEGER DEFAULT 60,
	notes TEXT,
	PRIMARY KEY (id),
	FOREIGN KEY(set_id) REFERENCES sets (id) ON DELETE CASCADE,
	FOREIGN KEY(exercise_id) REFERENCES exercises (id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS workout_log_sets (
	id VARCHAR NOT NULL,
	log_id VARCHAR NOT NULL,
	set_id VARCHAR NOT NULL,
	completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	notes TEXT,
	PRIMARY KEY (id),
	FOREIGN KEY(log_id) REFERENCES workout_logs (id) ON DELETE CASCADE,
	FOREIGN KEY(set_id) REFERENCES sets (id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS activities (
	id VARCHAR NOT NULL,
	log_id VARCHAR NOT NULL,
	exercise_id VARCHAR,
	exercise_name VARCHAR(200) NOT NULL,
	category VARCHAR(11) NOT NULL,
	duration_seconds INTEGER NOT NULL,
	distance_km FLOAT,
	notes TEXT,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (id),
	FOREIGN KEY(log_id) REFERENCES workout_logs (id) ON DELETE CASCADE,
	FOREIGN KEY(exercise_id) REFERENCES exercises (id) ON DELETE SET NULL
);
`;

let db: DatabaseSync | null = null;

/** Opened on first use (not at import, so `next build` never touches the data). */
function conn(): DatabaseSync {
  if (db) return db;
  fs.mkdirSync(DATABASE_DIR, { recursive: true });
  const d = new sqlite.DatabaseSync(DB_PATH);
  d.exec("PRAGMA busy_timeout = 5000");
  d.exec(SCHEMA);
  migrate(d);
  db = d;
  return d;
}

/** Tiny additive migrations for older files (CREATE TABLE IF NOT EXISTS never alters tables). */
function migrate(d: DatabaseSync) {
  const cols = (table: string) => new Set(d.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name as string));
  const se = cols("set_exercises");
  const ex = cols("exercises");
  if (!se.has("rest_after_seconds")) d.exec("ALTER TABLE set_exercises ADD COLUMN rest_after_seconds INTEGER DEFAULT 60");
  if (!ex.has("image_files")) d.exec("ALTER TABLE exercises ADD COLUMN image_files TEXT");
  if (!ex.has("image_source")) d.exec("ALTER TABLE exercises ADD COLUMN image_source VARCHAR(200)");
}

type Param = string | number | boolean | null | undefined;
type Row = Record<string, SQLInputValue>;

const bind = (params: Param[]): SQLInputValue[] =>
  params.map((p) => (p === undefined ? null : typeof p === "boolean" ? (p ? 1 : 0) : p));

export function all<T = Row>(sql: string, ...params: Param[]): T[] {
  return conn().prepare(sql).all(...bind(params)) as T[];
}

export function one<T = Row>(sql: string, ...params: Param[]): T | undefined {
  return conn().prepare(sql).get(...bind(params)) as T | undefined;
}

export function run(sql: string, ...params: Param[]): number {
  return Number(conn().prepare(sql).run(...bind(params)).changes);
}

/** Run `fn` in one transaction. Keep it synchronous, so no other request can interleave. */
export function tx<T>(fn: () => T): T {
  const d = conn();
  d.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    d.exec("COMMIT");
    return out;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

/** The open connection, for the backup snapshot. */
export const connection = conn;

/** SQLite CURRENT_TIMESTAMP ("2026-11-28 10:35:44", UTC) → the JSON FastAPI sent ("2026-11-28T10:35:44"). */
export const isoTime = (v: unknown): string => String(v).replace(" ", "T");

/** Enums are stored by name: "STRENGTH" ↔ "strength". */
export const fromEnum = (v: unknown) => String(v).toLowerCase();
export const toEnum = (v: string) => v.toUpperCase();
