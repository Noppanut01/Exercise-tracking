# Deploying Workout Logger (Railway)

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

1. **Branch:** deploy from `main` (the rebuild was merged into it on 2026-11-28).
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
