# Deploying Workout Logger (Netlify)

Since 2026-12-08 the whole app is one Next.js project on Netlify:

```
Phone / laptop ──HTTPS──▶ Netlify
                           ├─ middleware.ts         sign-in check (APP_PASSWORD, 30-day cookie)
                           ├─ pages (app/**)        the UI
                           ├─ API (app/api/**)      Netlify Functions
                           │    ├─ Netlify Database  Postgres: exercises, sets, logs, activities
                           │    └─ Netlify Blobs     store "media" (ap-southeast-1): exercise pictures
                           └─ deploys on every push to `main`
```

Everything lives in `frontend/`. The site's **base directory is `frontend`**; build settings are in
`frontend/netlify.toml`. The build also reads `../design-system` (Netlify clones the whole repo).

## Environment variables (Netlify → Project configuration → Environment variables)

| Name | Value |
|---|---|
| `APP_PASSWORD` | **Required.** Your sign-in password. Long and unique. Changing it signs every device out. Without it the site is open to anyone. |
| `APP_TZ` | Optional. Default `Asia/Bangkok`. Decides what "today" is for streaks. |

The database connection is provided by Netlify automatically (no variable to set).

## First setup (owner, once)

1. Netlify → **Add new project → Import an existing project → GitHub** → `Noppanut01/Exercise-tracking`.
2. Branch to deploy: `main`. **Base directory: `frontend`**. Leave the build command and publish
   directory as detected (they come from `frontend/netlify.toml`).
3. Before the first deploy, add the environment variable **`APP_PASSWORD`**.
4. Deploy. The first deploy provisions Netlify Database and applies
   `frontend/netlify/database/migrations/*` automatically.
   - If the deploy log says *database feature not available for this account*, the account is on a
     legacy plan: switch the team to the current **Free** (credit-based) plan, then redeploy.
5. Open the site, sign in, *Add to Home Screen* on the phone.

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
file restores into an empty app (a new site, or local dev).

## Schema changes

Add a **new** file under `frontend/netlify/database/migrations/` (e.g.
`netlify database migrations new -d "add something"`). It is applied on the next deploy, before
publishing; a failing migration blocks the publish. Never edit, rename or delete an applied migration.

## Local development

```bash
npm i -g netlify-cli            # once
cd frontend
npm install
netlify dev                     # http://localhost:8888, local Postgres + local Blobs
netlify database migrations apply   # in another terminal, the first time and after new migrations
```

Sign-in is off locally unless you start it with `APP_PASSWORD=... netlify dev`. To get data, restore a
backup file on **Your data**, or run `python3 scripts/seed_workouts.py http://localhost:8888/api`.

`netlify dev` quirk: when an API route returns 404, the dev proxy retries `….html` / `…/index.html`,
so a POST that should 404 shows up as 405 and `/api/logs/<missing day>` as 422. Production is not
affected.
