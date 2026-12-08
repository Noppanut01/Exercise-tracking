# Deploying Workout Logger (Netlify + Neon)

Since 2026-12-08 the whole app is one Next.js project on Netlify, with its data on Neon:

```
Phone / laptop ──HTTPS──▶ Netlify  (project: workout-logger-np)
                           ├─ middleware.ts         sign-in check (APP_PASSWORD, 30-day cookie)
                           ├─ pages (app/**)        the UI
                           ├─ API (app/api/**)      Netlify Functions
                           │    ├─ Neon Postgres     DATABASE_URL: exercises, sets, logs, activities
                           │    └─ Netlify Blobs     store "media" (ap-southeast-1): exercise pictures
                           └─ build: node scripts/migrate.mjs && npm run build
```

Everything lives in `frontend/`. The repo-root `netlify.toml` sets `base = "frontend"`; build settings
are in `frontend/netlify.toml`. The build also reads `../design-system` (Netlify gets the whole repo).

Why Neon and not Netlify Database: the Netlify team is on the older plan, and Netlify Database
answered `403 database feature not available for this account` on deploy.

## Environment variables (Netlify → Project configuration → Environment variables)

| Name | Value |
|---|---|
| `APP_PASSWORD` | **Required.** Your sign-in password. Changing it signs every device out. Without it the site is open to anyone. |
| `DATABASE_URL` | **Required.** Neon connection string (the *pooled* one, `...-pooler...`, with `sslmode=require`). Mark it as secret. |
| `APP_TZ` | Optional. Default `Asia/Bangkok`. Decides what "today" is for streaks. |

`DATABASE_URL` must be available to **Builds** (migrations run during the build) and **Functions**.

## First setup (owner, once)

1. **Neon:** sign up at neon.tech (free plan, no card). Create a project, region **AWS Asia Pacific
   (Singapore)**, Postgres 16 or 17. Dashboard → **Connect** → turn on *Connection pooling* → copy the
   connection string.
2. **Netlify:** project `workout-logger-np` → Environment variables → add `DATABASE_URL` (paste) and
   `APP_PASSWORD`.
3. Deploy. The build creates the tables (`frontend/db/migrations/*`) before building the app.
4. Open the site, sign in, *Add to Home Screen* on the phone.
5. Optional, for automatic deploys on every push to `main`: Project configuration → Build & deploy →
   **Link repository** → GitHub → `Noppanut01/Exercise-tracking`, branch `main`.

## Moving the data from the old app

The old app kept its data in `~/WorkoutLogger/data` on the Mac.

```bash
python3 scripts/export_sqlite_backup.py
```

writes `~/Desktop/workout-logger-backup.json` (tables + pictures). Then on the new site:
**Your data → Restore → Choose backup file**. Restore only works while the app is empty, so it can
never overwrite real data. Delete the file afterwards (it is your personal data).

## Backup

**Your data → Download backup** gives one JSON file with every table and every picture. The same
file restores into an empty app (a new site, or local dev). Neon also keeps its own short history.

## Schema changes

Add a **new** file to `frontend/db/migrations/` named `<timestamp>_<what>.sql`. `scripts/migrate.mjs`
applies files in name order, once each (tracked in `schema_migrations`), during the next build; a
failing migration fails the build, so nothing half-done is published. Never edit or rename an applied
file. Keep changes backwards-compatible (add columns/tables first, drop later).

## Local development

Use a separate Neon **branch** (Neon dashboard → Branches → New branch `dev`) so local work never
touches real data. Put its connection string in `frontend/.env.local` (gitignored):

```bash
DATABASE_URL=postgres://...dev-branch...
```

```bash
npm i -g netlify-cli            # once
cd frontend && npm install
node --env-file=.env.local scripts/migrate.mjs
netlify dev                     # http://localhost:8888 (Next + local Blobs); sign-in off locally
```

Start it with `APP_PASSWORD=... netlify dev` to try sign-in. To get data, restore a backup on
**Your data**, or run `python3 scripts/seed_workouts.py http://localhost:8888/api`.

`netlify dev` quirk: when an API route returns 404, the dev proxy retries `….html` / `…/index.html`,
so a POST that should 404 shows up as 405 and `/api/logs/<missing day>` as 422. Production is not
affected.
