# Deploying Workout Logger

**Current setup (2026-12-18): Vercel + Turso + Vercel Blob**, with the owner's MacBook + Tailscale still running
next to it. The two have **separate data**: Turso was copied from the Mac on 2026-12-18 22:06 (Bangkok); nothing syncs after that.
The Railway instructions further down still work if you ever move to a paid host.

## Vercel

```
Browser ──HTTPS──▶ Vercel (hnd1, Tokyo) Next.js: pages + /api/* ──▶ Turso `workout-logger` (aws-ap-northeast-1)
          /login (account in Turso)                           └──▶ Vercel Blob `workout-logger-media` (private, hnd1)
```

- URL: https://workout-logger-bice.vercel.app. Sign in on `/login` with the account in the Turso database. It's made
  once, from the terminal, by the owner (the script asks for the username and the password twice, hidden; a 1-day token
  is minted just for it and never printed):
  ```bash
  cd frontend
  TURSO_DATABASE_URL=libsql://workout-logger-noppanut01.aws-ap-northeast-1.turso.io \
    TURSO_AUTH_TOKEN="$(turso db tokens create workout-logger -e 1d)" npm run create-user
  ```
  It refuses if an account already exists. To change the password, delete the row (`turso db shell workout-logger
  "DELETE FROM users; DELETE FROM sessions"`) and run it again.
- Project `workout-logger` (team noppanut01s-projects): Root Directory `frontend`, function region `hnd1`, Node 26.x.
- Deploys: GitHub is connected, so a push to `main` builds production. By hand from the repo root: `vercel deploy --prod`
  (`.vercelignore` keeps `data/` and env files out of the upload). Pushes to other branches build previews, which have no
  Turso variables, so their API doesn't work. Use production.
- Environment variables (production): `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` (sensitive),
  `APP_TZ=Asia/Bangkok`, and `BLOB_READ_WRITE_TOKEN` (added by connecting the Blob store).
- How the code picks a backend: `TURSO_DATABASE_URL` set → Turso, otherwise the local SQLite file. Blob credentials set →
  Blob, otherwise `$DATABASE_DIR/media`. The Mac sets neither, so it's unchanged.
- Rotating the Turso token: `turso db tokens invalidate workout-logger`, then `turso db tokens create workout-logger` into
  `vercel env add TURSO_AUTH_TOKEN --environment production --sensitive --force` (pipe it via a shell variable; `vercel`
  reads stdin before a slow command has written it) and redeploy.
- Limits: Vercel caps a function's request and response at 4.5 MB. Picture uploads bigger than that fail on Vercel (the app
  allows 8 MB), and `/api/backup` will fail once pictures pass ~4.5 MB in total (2.7 MB on 2026-12-18).
- Backup: `/api/backup` builds the same zip as on the Mac (a SQLite file copied out of Turso + `media/` from Blob).
  Turso also keeps its own point-in-time restore.

## Home: this Mac + Tailscale

```
Phone (Tailscale app) ──HTTPS, tailnet only──▶ tailscale serve ──▶ 127.0.0.1:3100 Next.js (standalone)
                                                                        │ pages + /api/* route handlers
                                                                        ▼
                                                          ~/WorkoutLogger/data (workout.db + media/)
```

`deploy/home/workout-logger.sh` does the Mac side:

| Command | What it does |
|---|---|
| `install` | Clones `main` from this checkout into `~/WorkoutLogger/app`, copies `data/` once into `~/WorkoutLogger/data`, builds, and installs one LaunchAgent (`com.workoutlogger.frontend`) that starts at login and restarts if it crashes. Removes the old FastAPI agent (`com.workoutlogger.backend`) if it's there. |
| `update` | After merging into `main`: pull, rebuild, restart. **This is "deploy" now.** Needs Node 22.16+ (built-in SQLite). |
| `status` / `logs` | Is it up; last log lines (`~/WorkoutLogger/logs`). |
| `uninstall` | Stops and removes the LaunchAgents. Keeps the data and the app copy. |

- The app listens on `127.0.0.1` only, so nothing is open to the Wi-Fi network; only devices in your tailnet can reach it.
- Sign-in (since 2026-12-18): the first `update` after that needs an account in the Mac's database, made once by you:
  `cd ~/WorkoutLogger/app/frontend && DATABASE_DIR=~/WorkoutLogger/data npm run create-user`.
- Your real data is `~/WorkoutLogger/data` (separate from the dev checkout's `data/`, which stays for testing). Back it up: Time Machine, or open `/api/backup` in the app.
- The app is only reachable while the Mac is **awake**. Closing the lid sleeps a MacBook. On power, turn on System Settings → Battery → Options → *Prevent automatic sleeping on power adapter when the display is off*.

### Tailscale (once, by the owner)
1. Install Tailscale on the Mac (tailscale.com/download or the Mac App Store) and sign in.
2. Install Tailscale on the phone and sign in with the same account.
3. In the Tailscale admin console → DNS: turn on **MagicDNS** and **HTTPS Certificates**.
4. On the Mac: `tailscale serve --bg 3100` (with the App Store app, the CLI is
   `/Applications/Tailscale.app/Contents/MacOS/Tailscale`). It prints the URL,
   `https://<mac-name>.<tailnet>.ts.net`. Open it on the phone and *Add to Home Screen*.

`serve` is remembered across restarts. `tailscale serve status` shows it; `tailscale serve --https=443 off` removes it.

---

# Railway (alternative, paid)

One Railway service from this repo (Next.js serves the pages and the API), with a volume:

```
Phone ──HTTPS──▶ Next.js (public, /login) ──▶ SQLite + media/ on a volume at /data
```

## Environment variables

| Variable | Value |
|---|---|
| `APP_TZ` | `Asia/Bangkok` (default in the Dockerfile). Decides what "today" is for streaks. |
| `DATABASE_DIR` | `/data` (default in the Dockerfile). Must be the volume's mount path. |

Read at runtime, so changing them only needs a redeploy, not a rebuild.

## First deploy

Names and menus below are Railway's at the time of writing; they move around sometimes.

1. **Branch:** deploy from `main`.
   Work happens on `claude/read-context-md-m0fcE`; merging into `main` is what goes live.
2. **New project** → *Deploy from GitHub repo* → this repo.
3. **Settings**
   - Root Directory: leave empty (the repo root; the build needs `design-system/`)
   - Config file (Railway config as code): `/frontend/railway.json`
   - Branch: `main`
   - Networking → *Generate Domain*, port `3000`.
4. **Add a Volume**, mount path `/data`. Without it every deploy starts with an empty database.
5. Deploy, then create the account on the volume once (Railway shell: `cd /app && npm run create-user`, or copy a
   `workout.db` that already has one). Open the domain, sign in on `/login`,
   then *Add to Home Screen* on the phone.

Health check: `/healthz` (public, shows no data).

## Backup

Open `https://<your-domain>/api/backup` (signed in). It downloads
`workout-YYYY-MM-DD.zip`: `workout.db` (a consistent SQLite snapshot taken while the app
runs) and `media/` (exercise pictures). Do this now and then; Railway volumes aren't
backed up by this app.

There's no restore button yet. To restore, put `workout.db` and `media/` back in the data
folder (`/data` on the volume, `~/WorkoutLogger/data` on the Mac) and restart the app.

Exercise pictures from the library are copied from GitHub (free-exercise-db) when you pick
them, so the server needs outbound internet; after that they're served from the data folder.

## Run the production build locally

```bash
cd frontend
npm run build
cp -r public .next/standalone/ && cp -r .next/static .next/standalone/.next/
cd .next/standalone
PORT=3100 DATABASE_DIR=$PWD/../../../data node server.js   # sign in with the account from npm run create-user
```

With Docker running, the image builds the same way Railway builds it:

```bash
docker build -f frontend/Dockerfile -t wl-app .
```
