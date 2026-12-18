/**
 * The database. Two backends behind one async API:
 * - Turso (libSQL over HTTP) when TURSO_DATABASE_URL is set (Vercel), with TURSO_AUTH_TOKEN.
 * - Otherwise the local SQLite file `$DATABASE_DIR/workout.db` (default `../data`, i.e. `<repo>/data`
 *   when run from frontend/), read with Node's built-in SQLite (no native packages). The Mac runs this.
 *
 * Kept as SQLAlchemy left it: enums stored by NAME ("STRENGTH", "REPS"), timestamps as UTC
 * "YYYY-MM-DD HH:MM:SS" from CURRENT_TIMESTAMP, foreign keys not enforced (cascades are done
 * in code, as the ORM did).
 */
import { AsyncLocalStorage } from "node:async_hooks";
import fs from "node:fs";
import path from "node:path";
import type { SQLInputValue } from "node:sqlite";

// Loaded at run time so the bundler never has to resolve `node:sqlite`.
const sqlite = () => process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");

export const DATABASE_DIR = path.resolve(process.env.DATABASE_DIR || "../data");
export const DB_PATH = path.join(DATABASE_DIR, "workout.db");
const TURSO_URL = process.env.TURSO_DATABASE_URL;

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
CREATE TABLE IF NOT EXISTS users (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	username VARCHAR(32) NOT NULL UNIQUE,
	password_hash TEXT NOT NULL,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS sessions (
	id VARCHAR NOT NULL,
	user_id INTEGER NOT NULL,
	expires_at INTEGER NOT NULL,
	PRIMARY KEY (id),
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);
`;

// Copied into the backup. Sessions are left out: signing in again is enough after a restore.
const TABLES = ["exercises", "sets", "workout_logs", "set_exercises", "workout_log_sets", "activities", "users"];

type Param = string | number | boolean | null | undefined;
type Row = Record<string, unknown>;
type Value = SQLInputValue;

/** What a query runs on: the whole database, or one open transaction. */
interface Exec {
  all(sql: string, args: Value[]): Promise<Row[]>;
  run(sql: string, args: Value[]): Promise<number>;
}

interface Driver extends Exec {
  tx<T>(fn: () => Promise<T>): Promise<T>;
  /** Write a standalone SQLite copy of the database to `dest` (for the backup zip). */
  snapshot(dest: string): Promise<void>;
}

const inTx = new AsyncLocalStorage<Exec>();

/** Tiny additive migrations for older files (CREATE TABLE IF NOT EXISTS never alters tables). */
async function migrate(q: Exec) {
  const cols = async (table: string) => new Set((await q.all(`PRAGMA table_info(${table})`, [])).map((c) => c.name as string));
  const se = await cols("set_exercises");
  const ex = await cols("exercises");
  if (!se.has("rest_after_seconds")) await q.run("ALTER TABLE set_exercises ADD COLUMN rest_after_seconds INTEGER DEFAULT 60", []);
  if (!ex.has("image_files")) await q.run("ALTER TABLE exercises ADD COLUMN image_files TEXT", []);
  if (!ex.has("image_source")) await q.run("ALTER TABLE exercises ADD COLUMN image_source VARCHAR(200)", []);
}

function localDriver(): Driver {
  fs.mkdirSync(DATABASE_DIR, { recursive: true });
  const d = new (sqlite().DatabaseSync)(DB_PATH);
  d.exec("PRAGMA busy_timeout = 5000");
  d.exec(SCHEMA);
  const q: Exec = {
    all: async (sql, args) => d.prepare(sql).all(...args) as Row[],
    run: async (sql, args) => Number(d.prepare(sql).run(...args).changes),
  };
  // One shared connection: while a transaction is open, other requests' queries wait for it.
  let held: Promise<void> | null = null;
  const idle = async () => {
    while (held) await held;
  };
  return {
    all: async (sql, args) => (await idle(), q.all(sql, args)),
    run: async (sql, args) => (await idle(), q.run(sql, args)),
    async tx(fn) {
      await idle();
      let release!: () => void;
      held = new Promise((r) => (release = r));
      d.exec("BEGIN IMMEDIATE");
      try {
        const out = await inTx.run(q, fn);
        d.exec("COMMIT");
        return out;
      } catch (e) {
        d.exec("ROLLBACK");
        throw e;
      } finally {
        held = null;
        release();
      }
    },
    async snapshot(dest) {
      await idle();
      await sqlite().backup(d, dest);
    },
  };
}

async function tursoDriver(url: string): Promise<Driver> {
  // The HTTP client: plain fetch, no native module.
  const { createClient } = await import("@libsql/client/web");
  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  type Runner = Pick<typeof client, "execute">;
  const on = (c: Runner): Exec => ({
    async all(sql, args) {
      const rs = await c.execute({ sql, args: args as never });
      return rs.rows.map((r) => Object.fromEntries(rs.columns.map((col, i) => [col, r[i]])));
    },
    run: async (sql, args) => (await c.execute({ sql, args: args as never })).rowsAffected,
  });
  const q = on(client);
  await client.executeMultiple(SCHEMA);
  await migrate(q);
  return {
    ...q,
    async tx(fn) {
      const t = await client.transaction("write");
      try {
        const out = await inTx.run(on(t), fn);
        await t.commit();
        return out;
      } catch (e) {
        await t.rollback().catch(() => {});
        throw e;
      } finally {
        t.close();
      }
    },
    async snapshot(dest) {
      // Copy every table, in rowid order, into a fresh file with the same schema.
      const out = new (sqlite().DatabaseSync)(dest);
      try {
        out.exec(SCHEMA);
        for (const table of TABLES) {
          const rows = await q.all(`SELECT * FROM ${table} ORDER BY rowid`, []);
          if (!rows.length) continue;
          const cols = Object.keys(rows[0]);
          const insert = out.prepare(
            `INSERT INTO ${table} (${cols.map((c) => `"${c}"`).join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`
          );
          for (const r of rows) insert.run(...cols.map((c) => r[c] as Value));
        }
      } finally {
        out.close();
      }
    },
  };
}

let driver: Promise<Driver> | null = null;

/** Opened on first use (not at import, so `next build` never touches the data). */
function conn(): Promise<Driver> {
  driver ??= (async () => {
    if (TURSO_URL) return tursoDriver(TURSO_URL);
    const d = localDriver();
    await migrate(d);
    return d;
  })().catch((e) => {
    driver = null; // try again on the next request
    throw e;
  });
  return driver;
}

const bind = (params: Param[]): Value[] =>
  params.map((p) => (p === undefined ? null : typeof p === "boolean" ? (p ? 1 : 0) : p));

const exec = async (): Promise<Exec> => inTx.getStore() ?? (await conn());

export async function all<T = Row>(sql: string, ...params: Param[]): Promise<T[]> {
  return (await (await exec()).all(sql, bind(params))) as T[];
}

export async function one<T = Row>(sql: string, ...params: Param[]): Promise<T | undefined> {
  return (await all<T>(sql, ...params))[0];
}

export async function run(sql: string, ...params: Param[]): Promise<number> {
  return (await exec()).run(sql, bind(params));
}

/** Run `fn` in one transaction. Every all/one/run awaited inside it uses that transaction. */
export async function tx<T>(fn: () => Promise<T>): Promise<T> {
  if (inTx.getStore()) return fn();
  return (await conn()).tx(fn);
}

/** A standalone SQLite copy of the database, for the backup zip. */
export async function snapshot(dest: string): Promise<void> {
  return (await conn()).snapshot(dest);
}

/** SQLite CURRENT_TIMESTAMP ("2026-11-28 10:35:44", UTC) → the JSON FastAPI sent ("2026-11-28T10:35:44"). */
export const isoTime = (v: unknown): string => String(v).replace(" ", "T");

/** Enums are stored by name: "STRENGTH" ↔ "strength". */
export const fromEnum = (v: unknown) => String(v).toLowerCase();
export const toEnum = (v: string) => v.toUpperCase();
