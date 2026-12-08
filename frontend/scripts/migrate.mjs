// Apply the SQL files in db/migrations to DATABASE_URL, in name order, each once.
// Runs before every Netlify build (see netlify.toml), and by hand for local dev:
//   DATABASE_URL=postgres://... node scripts/migrate.mjs
// Applied names are kept in schema_migrations. Never edit an applied file; add a new one.
import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "db", "migrations");
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Add it in Netlify → Project configuration → Environment variables.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  const applied = new Set((await client.query(`SELECT name FROM schema_migrations`)).rows.map((r) => r.name));
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  let count = 0;
  for (const file of files) {
    const name = file.replace(/\.sql$/, "");
    if (applied.has(name)) continue;
    const sql = await readFile(join(dir, file), "utf8");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query(`INSERT INTO schema_migrations (name) VALUES ($1)`, [name]);
      await client.query("COMMIT");
      console.log(`migrated: ${name}`);
      count++;
    } catch (e) {
      await client.query("ROLLBACK");
      console.error(`migration failed: ${name}\n${e.message}`);
      process.exit(1);
    }
  }
  console.log(count ? `${count} migration(s) applied` : "database is up to date");
} finally {
  await client.end();
}
