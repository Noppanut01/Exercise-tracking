import "server-only";
import { getConnectionString } from "@netlify/database";
import pg, { type PoolClient, type QueryResultRow } from "pg";

/**
 * Netlify Database (Postgres). `netlify dev` gives a local database; deploys use the
 * production (or preview-branch) database. Our own pg.Pool on Netlify's connection string
 * (one pg version for types); created on first use so builds never connect.
 */
let shared: pg.Pool | null = null;
const pool = () => (shared ??= new pg.Pool({ connectionString: getConnectionString(), max: 3 }));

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
