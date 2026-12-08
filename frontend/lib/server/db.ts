import "server-only";
import pg, { type PoolClient, type QueryResultRow } from "pg";

/**
 * Postgres on Neon (free plan). The connection string comes from DATABASE_URL, set in Netlify's
 * environment variables (and in .env.local for local dev). Created on first use, so builds
 * never connect. A small pool per function instance; Neon's pooled host handles the rest.
 */
let shared: pg.Pool | null = null;

function pool(): pg.Pool {
  if (!shared) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    shared = new pg.Pool({ connectionString, max: 3, idleTimeoutMillis: 10_000 });
  }
  return shared;
}

export type Queryable = { query: PoolClient["query"] };

/** Rows of one parameterised query ($1, $2, …). */
export async function q<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
  client?: Queryable
): Promise<T[]> {
  const res = await (client ?? pool()).query<T>(text, params as unknown[]);
  return res.rows;
}

/** First row or null. */
export async function one<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = [], client?: Queryable) {
  return (await q<T>(text, params, client))[0] ?? null;
}

/** Run `fn` in one transaction (BEGIN / COMMIT, ROLLBACK on error). */
export async function tx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const out = await fn(client);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

/** Postgres unique_violation. */
export const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === "23505";
