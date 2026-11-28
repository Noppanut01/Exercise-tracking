# Deploying Workout Logger

**Current setup (2026-11-29): the owner's MacBook + Tailscale** (free; Railway's trial ran out).
The Railway instructions further down still work if you ever move to a paid host.

## Home: this Mac + Tailscale

```
Phone (Tailscale app) ──HTTPS, tailnet only──▶ tailscale serve ──▶ 127.0.0.1:3100 Next.js (standalone)
                                                                        │ /api/* proxy
                                                                        ▼
                                                    127.0.0.1:8100 FastAPI ──▶ ~/WorkoutLogger/data
```

`deploy/home/workout-logger.sh` does the Mac side:

| Command | What it does |
|---|---|
| `install` | Clones `main` from this checkout into `~/WorkoutLogger/app`, copies `data/` once into `~/WorkoutLogger/data`, builds, and installs two LaunchAgents (`com.workoutlogger.backend`, `com.workoutlogger.frontend`) that start at login and restart if they crash. |
| `update` | After merging into `main`: pull, rebuild, restart. **This is "deploy" now.** |
| `status` / `logs` | Are both up; last log lines (`~/WorkoutLogger/logs`). |
| `uninstall` | Stops and removes the LaunchAgents. Keeps the data and the app copy. |

- Both services listen on `127.0.0.1` only, so nothing is open to the Wi-Fi network. No `APP_PASSWORD`: only devices in your tailnet can reach it.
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

Two Railway services from this repo, in one project:

```
Phone ──HTTPS──▶ frontend (Next.js, public, one password)
                    │  /api/* proxied over Railway's private network
                    ▼
                 backend (FastAPI, no public domain) ──▶ SQLite on a volume at /data
```

The browser only ever talks to the frontend. The backend has no public URL, so the
password on the frontend protects everything.

## Environment variables

| Service | Variable | Value |
|---|---|---|
| backend | `APP_TZ` | `Asia/Bangkok` (default in the Dockerfile). Decides what "today" is for streaks. |
| backend | `DATABASE_DIR` | `/data` (default in the Dockerfile). Must be the volume's mount path. |
| frontend | `BACKEND_URL` | `http://${{backend.RAILWAY_PRIVATE_DOMAIN}}:8000` |
| frontend | `APP_PASSWORD` | A long password of your choice. Unset = no password (local dev only). |

Read at runtime, so changing them only needs a redeploy, not a rebuild.

## First deploy

Names and menus below are Railway's at the time of writing; they move around sometimes.

1. **Branch:** deploy from `main`.
   Work happens on `claude/read-context-md-m0fcE`; merging into `main` is what goes live.
2. **New project** → *Deploy from GitHub repo* → this repo. Rename the service to **`backend`**
   (the private hostname `backend.railway.internal` comes from this name).
3. **backend → Settings**
   - Root Directory: `backend`
   - Config file (Railway config as code): `/backend/railway.json`
   - Branch: `main`
   - Networking: **don't** generate a public domain.
4. **backend → add a Volume**, mount path `/data`. Without it every deploy starts with an empty database.
5. **New service** in the same project → *GitHub repo* → the same repo. Rename it **`frontend`**.
6. **frontend → Settings**
   - Root Directory: leave empty (the repo root; the build needs `design-system/`)
   - Config file: `/frontend/railway.json`
   - Branch: `main`
   - Networking → *Generate Domain*, port `3000`.
7. **frontend → Variables**: `BACKEND_URL` and `APP_PASSWORD` from the table above.
8. Deploy both. Open the frontend's domain, sign in with any username and your password,
   then *Add to Home Screen* on the phone.

Health checks: backend `/health`, frontend `/healthz` (public, shows no data).

## Backup

Open `https://<your-domain>/api/backup` (signed in). It downloads
`workout-YYYY-MM-DD.zip`: `workout.db` (a consistent SQLite snapshot taken while the app
runs) and `media/` (exercise pictures). Do this now and then; Railway volumes aren't
backed up by this app.

There's no restore button yet. To restore, put `workout.db` and `media/` back in `/data`
on the volume and restart the backend.

Exercise pictures from the library are copied from GitHub (free-exercise-db) when you pick
them, so the backend needs outbound internet; after that they're served from the volume.

## Run the production build locally

```bash
cd frontend
npm run build
cp -r public .next/standalone/ && cp -r .next/static .next/standalone/.next/
cd .next/standalone
PORT=3100 BACKEND_URL=http://localhost:8000 APP_PASSWORD=try-me node server.js
```

With Docker running, the images build the same way Railway builds them:

```bash
docker build -t wl-backend backend
docker build -f frontend/Dockerfile -t wl-frontend .
```
