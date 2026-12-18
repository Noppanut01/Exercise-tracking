# Progress

Shared log for cloud and local development. Update it in the same commit as the work.
Newest entries go at the top of the log. Keep "Next up" current.

## Status at a glance

| Area | Status |
|------|--------|
| API (exercises, sets, logs, stats) | ✅ Next.js route handlers (moved from FastAPI 2026-12-18); same JSON as before, checked call by call. Database: local SQLite file or Turso (`TURSO_DATABASE_URL`); pictures: local folder or Vercel Blob |
| Streak logic (lenient mode) | ✅ Done, tested 5 scenarios plus an end-to-end API check |
| Frontend scaffold (Next 15, Tailwind, API client, types) | ✅ Done, `tsc` and `npm run build` pass |
| Design system (`design-system/`) wired into frontend | ✅ Tokens, Tailwind theme, fonts, `<Icon>`, primitives in `components/ui/`, AppShell (tab bar / top nav) |
| Dashboard page `/` | ✅ Rebuilt on the design system (Today card 3 states, Rest button works, stat tiles, last 5 days) |
| Exercises page `/exercises` | ✅ Rebuilt on the design system (filter chips, add/edit sheet, overflow → confirm delete, empty state, "Used in N sets") |
| Sets page `/sets` (list + builder) | ✅ List of SetCards, `/sets/new` and `/sets/[id]` editor (reorder by drag or keyboard, Reps/Time, steppers, notes, remove with Undo, delete set) |
| Workout session `/sets/[id]/start` | ✅ CircularTimer / SessionButton / ProgressBar; time auto-advances, reps wait for Done and Start next set, rests auto; finish → Log to today |
| History page `/history` (calendar + log a day) | ✅ Month calendar with streak chain, legend, month totals; day sheet to switch Workout/Rest, add/remove sets, rest note, clear a day |
| Exercise pictures | ✅ Upload your own (photo/GIF) or pick from free-exercise-db; thumbnails in lists, picture shown right away in the session (small 160px timer beside it), Next-card thumbnail |
| Hand-logged activities | ✅ "Log activity" on the Today card (run, badminton…): pick or create an exercise, time, optional km, note. Counts as a workout day |
| Deployment (Vercel) | ✅ https://workout-logger-bice.vercel.app since 2026-12-18: Turso `workout-logger`, private Blob `workout-logger-media`, functions in hnd1, sign-in page with one account in Turso (like Kept). Push to `main` deploys. Data copied from the Mac once; the two don't sync |
| Deployment (Mac) | ✅ Running on the owner's MacBook (`deploy/home/workout-logger.sh`, LaunchAgents, 127.0.0.1:3100). ✅ Next.js-only version (95d8762) live since 2026-12-18; old backend LaunchAgent removed, port 8100 free. ✅ Tailscale serve on (HTTPS, tailnet only). ⏳ Phone not in the tailnet yet. Railway trial expired (configs kept) |
| Automated tests | ⏳ None |

## Next up (in order)
0. **Owner:** create the sign-in account on Vercel's database (you type the username and password; see DEPLOY.md → Vercel). Until then the Vercel app shows the sign-in page and nothing gets in. Also run `npm run create-user` in `frontend/` once for local dev, and on the Mac when you next run `update` (DEPLOY.md → Home).
0. **Owner:** decide which copy is the real one from now on (Vercel or the Mac). They don't sync; anything logged on the Mac after 2026-12-18 22:06 isn't on Vercel. If it's Vercel, stop the Mac app (`deploy/home/workout-logger.sh uninstall`, keeps the data).
1. **Owner:** sign in to Tailscale on the phone (same account), open the `https://<mac>.<tailnet>.ts.net` URL, Add to Home Screen.
2. Then on the phone: run a session, log an activity, download `/api/backup` once.

## Known issues / tech debt
- `GET /logs/stats/summary`: `total_exercises` actually counts completed-set log entries (misnamed).
- Saving a log is all-or-nothing: `PUT /logs/{date}` replaces the whole `completed_sets` list. The workout session must send the existing sets plus the new one.
- Session state lives only in the page: a reload or leaving mid-set starts over. Nothing is saved until **Log to today**.
- Session beep needs a first tap to unlock audio (browser autoplay rules); a time-based exercise that starts the set beeps silently on iOS until then. Vibration + screen change always happen.
- Re-logging today with `PUT` resets `completed_at` of the earlier entries (the whole list is replaced).
- Theme follows the system only; there's no in-app light/dark override yet (README asks for one).
- BottomSheet has no swipe-down-to-close yet (scrim tap, Escape and Close work).
- Deleting a set also deletes its `WorkoutLogSet` rows (cascade), so past days can lose their sets and the streak can change. The confirm dialog says so.
- `rest_seconds` column default (60) still fills in when a Time exercise sends null. Harmless: nothing reads it for Time.
- No root `README.md` or `frontend/README.md` (deploy steps are in `DEPLOY.md`).
- Validation errors (422) now return `detail` as one sentence, not FastAPI's list of objects. The UI validates before sending, so this isn't visible.
- Vercel caps request/response bodies at 4.5 MB: uploads between 4.5 and 8 MB fail there, and `/api/backup` will fail once pictures total more than ~4.5 MB (2.7 MB now). Fix later by uploading straight to Blob from the browser and streaming the backup (or backing up from the CLI).
- Vercel preview deployments (non-`main` branches) have no Turso variables, so their API errors. Only production is set up.
- No restore button for backups; restoring means replacing `/data/workout.db` on the volume.
- Docker images weren't built locally (Docker wasn't running). The standalone Next build and the proxy/password were tested; the first Railway build is the real check of the Dockerfiles.
- History loads every log (`GET /logs?limit=5000`) to compute "streak day N" per day. Fine for one user; page it by month if it ever gets slow.
- The day note on History is the rest-day note only (`rest_day_note`). Workout days have per-set notes (set from the session), shown read-only in the day sheet.

## Log

### 2026-12-18 (local), sign-in page like Kept's (replaces APP_PASSWORD)
- Same design as Kept: `users` (scrypt hash) and `sessions` (id = SHA-256 of the cookie token, 30 days) tables, added to the schema with CREATE TABLE IF NOT EXISTS (Turso and the local file get them on first use). `POST /api/auth/login` (same error and timing for an unknown user, via a dummy hash), `/logout`, `GET /me`. `scripts/create-user.mts` (`npm run create-user`, plain Node type stripping, Node 22.18+) asks for the username and the password twice, hidden; refuses a second account.
- Enforcement: the middleware redirects pages without the cookie to `/login` and 401s the API; every API route checks the session in the database in `route()` (`{ public: true }` for login/logout/me/health). The client sends you to `/login` on any 401. The login page bounces a signed-in user to `/`.
- UI: `/login` (no AppShell) built only from Input, Button and ErrorBanner on a raised card (`max-w-dialog`, `rounded-xl`, `p-5`, `shadow-1`), with the AppShell wordmark. There's no login screen in the design system, so this is a composition of existing parts. Sign out is a ghost `sm` button at the end of Home's quick links. English copy, as in the rest of the UI.
- Backup now also copies `users` from Turso (not `sessions`), so a restore keeps the account. The local backup already copied the whole file.
- `APP_PASSWORD` removed from Vercel; the old Basic Auth is gone.
- Checked locally on a copy of the live data with a throwaway account: signed out → pages 307 to /login, API and media 401, /login, /api/health, /healthz, fonts 200; forged cookie 401; wrong password and unknown user 401 with the same message; right password → httpOnly, Secure, SameSite=Lax cookie for 30 days; the 106 reads match the Mac and 25 write checks pass with the cookie; sign-out and an expired session both 401. Screenshots (Brave via playwright-core) in light and dark: login, wrong-password banner, Home with Sign out (44 px), sign-out back to /login.


### 2026-12-18 (local), moved to Vercel + Turso + Vercel Blob
- `lib/server/db.ts` is async now, with two backends: Turso over HTTP (`@libsql/client/web`) when `TURSO_DATABASE_URL` is set, else the local `node:sqlite` file as before. `tx(async () => …)` uses AsyncLocalStorage so every query inside joins the transaction; on the local file, other requests wait while a transaction is open (one shared connection). All of `logs.ts`, `sets.ts`, `exercises.ts` just gained `await`s. Logic, SQL and JSON unchanged.
- `lib/server/media.ts`: private Vercel Blob (`media/<name>`, same names) when Blob is connected, else the folder. `/api/media/[name]` still serves them, so pictures stay behind the password. Backup copies Turso into a SQLite file (`snapshot`) and reads pictures from Blob.
- Data: Turso database `workout-logger` created from a `sqlite3 .backup` of `~/WorkoutLogger/data/workout.db` taken 22:06 (`turso db create --from-file`, so rowids and order are kept): 34 exercises, 6 sets, 105 set items, 9 logs, 3 completed sets, 7 activities. All 52 pictures copied to Blob with `vercel env run -- env BLOB_STORE_ID=store_vAtzg7YGciCUZ8iK vercel blob put … --access private --pathname media/<name>`.
- Vercel project `workout-logger`: Root Directory `frontend` (the build needs `design-system/`), function region `hnd1` (set in project settings; `vercel.json` regions in `frontend/` weren't picked up by CLI deploys from the root). `vercel link` connected the GitHub repo.
- Checked: the same 106 GETs (every list, set, day, 5 exercises, every picture byte for byte) are identical on the Mac, on local mode, on Turso mode and on production; 25 write checks (CRUD, 409s, rollback, rest day clears activities, activity on rest day, empty day removed, upload/read/delete picture, backup) and 12 parallel activity writes pass on local, Turso and production. Stats/streak equal (current 0, longest 6, 7 workouts). About 0.25–0.3 s per API call from Bangkok.
- Gotchas: `vercel link` writes `frontend/.env.local` with secrets (and `vercel blob create-store` adds the Blob token to it), which would switch local dev to Blob. It was deleted; don't `vercel env pull` into `frontend/`. The Blob CLI wants `BLOB_STORE_ID` alongside the OIDC token `vercel env run` provides. `vercel env add` reads stdin immediately, so pipe from a variable.
- Not changed: the Mac app keeps running the 2026-12-18 Next.js version on `~/WorkoutLogger/data` (no `update` run). Running `update` later is safe: without Turso/Blob variables it uses the local file and folder (tested against a copy of the live data).


### 2026-12-18 (local), deployed the Next.js-only app
- Merged into `main` and ran `deploy/home/workout-logger.sh update`. Live data checked after the deploy: 9 logs, 7 activities, stats as before.
- Backup taken first: `~/WorkoutLogger/backups/data-before-nextjs-api-20261218214821/` (copy of `data/` plus a `sqlite3 .backup` snapshot). Delete it once you're happy.
- `~/WorkoutLogger/app/backend/` (66 MB: the old `.venv` and `__pycache__`, untracked) is left behind in the deployed clone; safe to delete.

### 2026-12-18 (local), backend moved from FastAPI to Next.js
- The whole app is now one Next.js app: `app/api/**/route.ts` + `lib/server/` replace `backend/` (deleted), with the same paths and JSON. It reads the same `workout.db` with the same schema and on-disk format, through Node's built-in `node:sqlite` (loaded with `process.getBuiltinModule`, so the bundler never sees it; no native packages). The `/api/[...path]` proxy and `BACKEND_URL` are gone.
- Behaviour kept on purpose: null rests become 60 (the old column default); `updated_at` moves only when a set's name/description changes; deleting a set/exercise/log cascades in code (FKs aren't enforced in SQLite); deleting an exercise now sets `activities.exercise_id` to NULL as the schema says (before, it was left dangling; the UI never reads it). The streak code is a line-for-line port of `calculate_streaks()`.
- Checked: one script (80 calls: every endpoint, errors, uploads, library pick, backup, deletes) ran against FastAPI and then the new API, each on its own copy of the dev data. Results match except a missing picture now returns 404 (FastAPI crashed with 500). Same with the standalone production build. The backup zip passes `unzip -t` and `PRAGMA integrity_check`. Pages (/, exercises, sets, set editor, session, history) load with the real data and pictures.
- `deploy/home/workout-logger.sh`: one LaunchAgent (frontend, now with `DATABASE_DIR`/`APP_TZ`); `install`/`update` remove the old `com.workoutlogger.backend` agent; checks Node ≥ 22.16. `frontend/Dockerfile` sets `DATABASE_DIR=/data`. `scripts/seed_workouts.py` now takes `…/api` and has no trailing slashes (Next redirects those). DEPLOY.md and CLAUDE.md updated. `@types/node` 20 → 22.
- Gotcha: another Claude session briefly restored files from the reverted Netlify commit (96794a8, Postgres) into this folder at the same time; all of them were rewritten for SQLite here.

### 2026-12-09 (local), Netlify/Neon move cancelled; back to the Mac app
- Owner cancelled the move ("ยกเลิกทั้งหมด ... รัน local ค้างไว้ที่ port"): Netlify Database was refused on the legacy plan and setting up Neon needed steps only the owner can do. Reverted the three commits (Next.js API on Netlify DB/Blobs + sign-in, root netlify.toml, Neon switch) with `git revert`, so the work stays in history (96794a8, 0f0dfcd, 2b1df24) if it's ever wanted again.
- Kept one thing from it: Next.js 15.1.6 → 15.5.29 (security fix flagged by Netlify's build log). `tsc` + standalone `next build` pass.
- The live app stays the Mac one (`deploy/home/workout-logger.sh`, LaunchAgents, frontend 127.0.0.1:3100, backend 127.0.0.1:8100, data in `~/WorkoutLogger/data`). Tailscale serve turned off; open it on the Mac at http://127.0.0.1:3100.
- Left behind for the owner to delete if wanted: the Netlify project `workout-logger-np` (empty, never deployed, has `APP_PASSWORD`), `frontend/.netlify/` (local test DB from `netlify dev`, now gitignored).

### 2026-11-29 (local), warm-up / cool-down and new workout sets (content)
- `scripts/seed_workouts.py <api>` (idempotent): adds bodyweight exercises with Thai cues and free-exercise-db pictures, a 6-move dynamic **warm-up** (~3 min: march, arm circles, hip circles, torso twist, toe touches, inchworm) and a 6-stretch static **cool-down** (~5.5 min, 30 s per side: hamstring, quad, hip flexor, glute, shoulder, child's pose).
- "7 นาทีทุกวัน" now = warm-up + the original 8 moves + cool-down (~16 min). New sets, each wrapped in the same warm-up/cool-down: "ลดพุง HIIT (คาร์ดิโอ + แกนกลาง)" (3 rounds × 5 moves, 30 s on / 15 s off, ~22 min; the description says spot reduction isn't a thing), "หน้าท้อง แกนกลางลำตัว" (~26 min), "Full body กล้ามเนื้อมัดใหญ่" (~31 min), "ขาและก้น (กล้ามเนื้อมัดใหญ่)" (~30 min). Reps rows use 3 sets with 30–45 s rest; estimates count 3 s per rep.
- Run on the live app (`~/WorkoutLogger/data`, backed up first as `workout.db.before-seed-*`) and on dev. No pictures in the library for March in place, High knees, Calf raises, Wall sit, Jumping jacks (upload your own).

### 2026-11-29 (local), session: 3s get-ready + Restart
- Owner asked for a short countdown before starting and a way to start over. Every time-based exercise now opens with a 3-second "Get ready" (`GET_READY` in the session page; `Clock.ready` + `workSeconds`), then its own countdown starts by itself with a beep and a polite "Go". Reps exercises are unchanged (still wait for Done / Start next set).
- New 64px **Restart** IconButton (`retry` icon) before Pause and Skip on time-based exercises: back to the get-ready, and it un-pauses. In the short landscape layout the three controls sit in a 2-column grid beside the ring.
- CircularTimer: `mode="ready"` labelled "Get ready", work colour, never `timer-urgent` (that stays for the last 10s of a real countdown). New pattern for the owner to veto if wanted.
- Checked on 375×812 (light) and 812×375 (dark): 3→2→1 then Work 30, Restart mid-countdown and from paused, get-ready after a rest, landscape fits without scrolling.

### 2026-11-29 (local), fix: dashboard failed over Tailscale
- Over the `*.ts.net` URL the dashboard showed "Couldn't load your dashboard". Cause: Tailscale serve adds `X-Forwarded-Proto: https`; the `/api` proxy passed it to uvicorn, which (proxy headers on) built the `/logs` → `/logs/` trailing-slash redirect as `https://127.0.0.1:8100/...`. The proxy followed it with TLS to a plain-http server ("Invalid HTTP request received") → 502. Stats worked because that route has no redirect.
- Fix: `app/api/[...path]/route.ts` drops `Forwarded`/`X-Forwarded-*`/`X-Real-IP` before calling the private backend. Checked with the header on the dev server (200 for the redirected GET and POST paths), then shipped with `workout-logger.sh update`.
- `workout-logger.sh update` failed once with `Bootstrap failed: 5: Input/output error` (launchd still tearing the old job down), leaving the backend unloaded. `start_agents` now waits until the job is gone and retries bootstrap. Re-ran update: both services up; over the ts.net URL all 11 static files and the dashboard/sets/exercises APIs return 200.

### 2026-11-29 (local), Tailscale serve on
- Owner installed Tailscale on the Mac and enabled MagicDNS, HTTPS certificates and Serve. `tailscale serve --bg 3100` → the Mac's `*.ts.net` HTTPS name proxies to 127.0.0.1:3100 (tailnet only). Checked over HTTPS: `/healthz`, `/api/health`, stats and the home page all 200; Let's Encrypt cert (first request ~25s while it's issued, then ~0.1s).
- Gotcha: `tailscale serve` waits with "Serve is not enabled on your tailnet" until the owner approves it in the admin console, and needs HTTPS certificates on (DNS page). Running it twice at once gives a harmless "etag mismatch".

### 2026-11-29 (local), moved from Railway to the owner's Mac + Tailscale
- Railway: the trial had expired and the only service there was the old app (build failed 11 months ago); the rebuild was never deployed there, so nothing to migrate. Owner wanted free; chose their own computer + Tailscale.
- `deploy/home/workout-logger.sh` (install/update/status/logs/uninstall): separate clone of `main` in `~/WorkoutLogger/app`, data in `~/WorkoutLogger/data` (copied once from the dev `data/`), standalone Next build, two LaunchAgents with RunAtLoad + KeepAlive, bound to 127.0.0.1 (backend 8100, frontend 3100), no password (tailnet-only).
- Installed and checked on this Mac: both services running, app answers on 127.0.0.1:3100 with the copied data and pictures, killing the backend brings it back in ~4s.
- Gotcha: leftover `next start` test servers rename themselves `next-server`, so `pkill -f "node server.js"` misses them; they held port 3100. Find them with `lsof -iTCP:3100 -sTCP:LISTEN`.
- Gotcha: a MacBook asleep (lid closed) = app unreachable. See `DEPLOY.md` for the power setting.

### 2026-11-29 (local), hand-logged activities
- Owner: things done away from the screen (running, badminton) should be loggable. Decisions: they **count as a workout day** for the streak (rule updated in `CLAUDE.md`), record time + optional distance (km) + note, pick from the exercise library (or create one in the sheet), button on the Today card only.
- Backend: `activities` table (`Activity`, created by `create_all`): log_id, exercise_id (SET NULL), exercise_name + category copied, duration_seconds, distance_km, notes. `POST /logs/{date}/activities` (creates the day's log; a rest day becomes a workout day), `DELETE /logs/{date}/activities/{id}` (returns null and removes the log when the day is left empty). `is_workout_day` counts activities; `serialize_log` shared by list/get. `PUT` with `is_rest_day: true` clears activities. Stats: `workouts_this_week/month` now count workout days (fixes the old known issue that counted empty non-rest logs).
- Frontend: `components/ActivitySheet.tsx` (exercise chips as a radiogroup, cardio/sports first, "+ New" with name + category; Time stepper in min, step 5; Distance as a decimal input; Note). TodayCard: "Log activity" button in all three states, activities listed with a remove button (ConfirmDialog on Home), title like "1 set · 1 activity done", "Log a set" when none yet. History DaySheet lists the day's activities (read-only) and the rest-day confirm counts them. `lib/days.ts`: `dayState` counts activities, `activitySummary()` ("35 min · 5.2 km").
- Checked on 375×812, dark + light: log new "Running" 35 min 5.2 km + Thai note → card done, streak 1→2, History shows it; remove with confirm → back to pending, streak 1, empty log removed. API: bad exercise 404, 0 min 422, rest day → activity → workout day, workout day → rest clears activities.
- Local data: a "Running" (cardio) exercise was created during the test and kept.

### 2026-11-29 (local), session side by side on large screens
- Owner asked for picture left / timer right on big screens. Two-column `Stage` now applies when landscape and either short (≤600px tall, phone on its side) or wide (≥768px, tablet/laptop/desktop): `TWO_COL_QUERY`. On large screens it's used only when the exercise has a picture (`sideBySide`); rests and picture-less exercises stay one column there. Large two-column keeps the full 280px ring and 96px reps; short screens keep the 160px ring. The picture has no muted frame in two columns (it would be mostly empty bars).
- Checked: 1320×900, 1024×700 (fits, no scroll), 768×1024 portrait (one column), 812×375, 375×812 (unchanged).

### 2026-11-29 (local), responsive pass
- Audited every page at 320, 375×667, 375×812, ~600, 768×1024, 812×375 (phone on its side) and 1280×800. No horizontal overflow anywhere at 320.
- Session on short landscape screens (`(orientation: landscape) and (max-height: 600px)`, `useMediaQuery`): was 650px tall in a 375px screen. Now a two-column `Stage`: picture (or the ring) left; heading, ring/reps and actions right. Small 160px ring, reps count at `num-hero`, time controls stacked beside the ring. The right column centres with `my-auto` and scrolls if it ever overflows. Portrait layout unchanged. New pattern the owner can veto: it reuses system sizes only.
- Exercises filter chips: swipe row with no scrollbar on phones (bleeds to the screen edge), wraps from 768px.
- Sets: 2-column card grid from 768px (README: "2-column grid for … cards").
- Safe areas (viewport-fit=cover): page bottom padding and the toast clear the home indicator (`pb-tabbar-safe`, `bottom-tabbar-safe` in globals.css); side insets for the notch in AppShell and the session; session pages use `min-h-dvh`.

### 2026-11-29 (local), session shows the picture right away
- Owner asked for the picture to show without a tap. Removed "Show how" and its sheet. When the exercise has a picture, the session shows it inline (fills the leftover height, min 160px, frames animate) and the time-based ring switches to the small 160px CircularTimer (`size="sm"`, `.wl-timer-sm` in reference.css: digits `num-hero`). Reps keep the 96px count. No picture = the old layout.
- `ui/ExerciseImage` got `size="fill"`; Tailwind `timer-ring-sm` (160px) for size and min-height.
- Checked at 375×812 and 375×667 (Done and the controls stay on screen, no scroll), dark + light.
- Gotcha: after this Tailwind change the dev server kept serving old CSS even after a restart; `rm -rf frontend/.next` fixed it.

### 2026-11-28 (local), exercise pictures
- Owner asked for how-to pictures/animations per exercise and chose both sources.
- Backend: `exercises.image_files` (JSON list) + `image_source` (migration in `_migrate()`), files in `$DATABASE_DIR/media`. `GET /media/{name}`, `GET /library/search?q=`, `POST /exercises/{id}/image/library` (copies the frames from free-exercise-db, Unlicense), `POST /exercises/{id}/image` (multipart, JPEG/PNG/GIF/WebP by magic bytes, ≤8 MB), `DELETE /exercises/{id}/image`. Replacing or deleting cleans up files. `/backup` is now a zip with `media/`. New dependency `python-multipart`.
- Frontend: `ui/ExerciseImage` (44px still thumb with category-icon fallback; full size alternates frames every 1s, side by side under reduced motion), `components/PicturePicker` in the exercise sheet (Find a picture → search, Upload → photos are scaled to 1200px JPEG in the browser, GIFs kept, Remove). Applied on Save. Thumbnails on Exercises, the set editor and its picker; session gets a 64px "Show how" button (only when there's a picture) opening a sheet with a 64px close, and the rest "Next" card shows the next move's thumbnail. BottomSheet got a `session` prop.
- Local data: Plank, Push-up (Pushups) and Squats (Bodyweight_Squat) now have library pictures. Jumping jacks has none (not in the library); upload one.
- Checked in the browser (phone, light + dark): search, pick, frame animation, save, upload (PNG → 22 KB JPEG), Show how sheet, Next card, editor thumbs. API: bad file 415, bad media name 404, replace/delete remove files, backup zip contents.

### 2026-11-28 (local), merged into main
- Merged `claude/read-context-md-m0fcE` into `main` (merge commit `e9f0e5b`, no conflicts; main had no changes of its own). `main` is now the deploy branch; keep working on the feature branch and merge when ready to go live.
- `CLAUDE.md` and `DEPLOY.md` updated to say so.

### 2026-11-28 (local), deployment prep (Railway)
- Owner chose Railway + one password.
- Backend: `app/clock.py` (`APP_TZ`, default Asia/Bangkok) replaces `date.today()` in streaks/stats, so a UTC server agrees with the phone's date. `GET /backup` returns a SQLite snapshot (backup API). CORS trimmed to localhost + `FRONTEND_URL` (old Railway wildcard removed). `tzdata` added.
- Frontend: API client now calls same-origin `/api/...`; `app/api/[...path]/route.ts` proxies to `BACKEND_URL` at runtime (strips the Authorization header, 502 with a calm message if the backend is down). `middleware.ts` asks for `APP_PASSWORD` (Basic Auth) when set. `/healthz` is public. `next.config.ts`: `output: "standalone"`.
- `backend/Dockerfile` (+ volume `/data`, listens on `::`), `frontend/Dockerfile` (repo-root context because of `design-system/`), `.dockerignore`s, `backend/railway.json`, `frontend/railway.json`, `DEPLOY.md`.
- Tested with the standalone build: 401 without/with a wrong password, 200 with it, `/healthz` public, fonts served, GET/POST(307)/DELETE/404 pass through the proxy, backup download, 502 when the backend is down, and the app in the browser through `/api`.

### 2026-11-28 (local), history
- `/history` (`app/history/page.tsx`): Monday-first month grid of CalendarDays, prev/next month (next is disabled on the current month), streak chain between kept days (breaks at missed days and week edges, runs into an open today), legend, "This month" and "Rest days" tiles, StreakBadge in the app bar. Accessible names read like "Wednesday 25 November, rest day, streak day 4".
- `components/DaySheet.tsx`: Workout / Rest day SegmentedControl, completed sets with remove, "Add a set" picker, rest banner + note, Save (POST or PUT), and "Clear this day" (ConfirmDialog → `DELETE /logs/{date}`). Turning a day with sets into a rest day asks first. Future days can't be opened.
- `lib/days.ts`: `dayState`, `keepsStreak`, `streakAt` (same rule as `calculate_streaks()`), `monthDays`, `addDays`. The dashboard strip now uses it too.
- ErrorBanner got a `rest` tone (rest-soft, moon icon) for the rest-day notice. Tailwind: `legend-dot` 14px.
- Checked in the browser with seeded logs (then removed): phone + desktop, light + dark, rest→workout, missed→rest (streak 2→6), workout→rest confirm, clear day (chain breaks, streak 2), previous month, every control ≥44px.

### 2026-11-28 (local), workout session
- `/sets/[id]/start` (`app/sets/[id]/start/page.tsx`) with `lib/session.ts`: a set becomes work steps (one per reps set, one per time exercise) and rest steps (`rest_seconds` between sets, `rest_after_seconds` before the next exercise, none after the last, 0s dropped).
- Timer rules as in `CLAUDE.md`: time work and rests start and finish by themselves (beep + vibrate + screen change + polite announcement at 10s and 0); reps show **Done**; after a rest a reps set waits for **Start next set**. Pause/Resume and Skip on time work, **Skip rest** on rests. Countdown uses an end timestamp, so it doesn't drift. Screen wake lock where supported.
- Quit opens a ConfirmDialog (timer pauses while it's open). ConfirmDialog got a `session` prop for 64px buttons.
- Finish: check mark bump, elapsed min, streak preview (+1 only if today wasn't a workout day yet), optional note, **Log to today** → POST or PUT today's log, then back to `/`.
- New primitives: CircularTimer, SessionButton, ProgressBar (continuous + segmented). Tailwind: `progress-seg` 6px, `finish-mark` 96px, `animate-tick` (urgent pulse), `transition-ring`.
- Fixed: logging the same set twice in one day returned 404 (`POST`/`PUT /logs` compared against distinct sets).
- Deleted the old `components/Timer.tsx`.
- Checked in the browser on a phone viewport, light + dark, Thai name: reps → rest → Start next set → time auto-start, pause/resume, urgent colour, auto-advance, quit dialog pause/resume, finish, log new day (POST) and log again (PUT). All session controls ≥64px, SessionButton 88px.

### 2026-11-28 (local), sets
- `SetExercise.rest_after_seconds` added (rest before the next exercise); `rest_seconds` is now rest between sets only. `init_db()` runs a small additive migration (`_migrate()` in `database.py`) for existing SQLite files.
- `GET /sets` summaries now include `est_seconds` (work + rests, reps ≈ 3s each, no rest after the last exercise), `times_done` and `categories`.
- Fixed: a set can now contain the same exercise twice.
- New primitives: SetCard, NumberStepper (long-press repeat, spinbutton keys), SegmentedControl (radiogroup, arrow keys), ReorderHandle + `useReorder` (pointer drag from the handle, Space/arrows/Space by keyboard, live announcements). AppBar got an optional back link.
- `/sets` list and `components/SetEditor.tsx` (used by `/sets/new` and `/sets/[id]`). Save sits in the app bar, disabled with a hint until there's a name and one exercise.
- Checked in the browser: light + dark, phone, Thai names, keyboard and pointer reordering, Reps→Time, steppers, add from the sheet, remove + Undo, save, delete with confirm; every control ≥44px.

### 2026-11-28 (local), design system
- Added the design kit at `design-system/` and its UI rules to `CLAUDE.md` (**UI rules** section). Read it before any UI work.
- Wired it in: `globals.css` imports `design-system/tokens.css`; `tailwind.config.ts` is the kit's config plus a few component sizes copied from `reference.css` (appbar 56, tab pill 56×28, empty-art 72, day disc 36, dot 10, max-w content 720 / dialog 340, `scale-press`, keyframes). Fonts copied to `public/fonts/`.
- `<Icon>` uses `components/ui/icons.ts`, generated from `design-system/icons/` by `node scripts/gen-icons.mjs`.
- Primitives in `components/ui/`: AppShell, AppBar, Button, IconButton, Input, Textarea, CategoryChip (badge/icon/filter), List, ListRow, BottomSheet, ConfirmDialog, EmptyState, ErrorBanner, Skeleton, Toast, StreakBadge, StatTile, TodayCard, CalendarDay, SectionTitle (+ `useModal` for focus trap/Escape).
- Rebuilt `/` and `/exercises` on them; removed the search box (not in the design). Dashboard "today" now uses the local date (`lib/dates.ts`).
- API: exercises now return `set_count` (shown as "Used in N sets").
- Checked in the browser: light + dark, phone + desktop, Thai text, focus ring, every control ≥44px, add/duplicate/delete/rest-day flows.
- Gotcha: after changing `tailwind.config.ts`, restart `npm run dev` or you get "`bg-surface` class does not exist".

### 2026-11-28 (local)
- Built `/exercises` (`frontend/app/exercises/page.tsx`): grouped by category, category filter chips with counts, search, inline add/edit form, delete with a confirm that warns it's removed from sets too (backend cascades).
- Tested in the browser against a live backend; dashboard also loads fine.
- Local setup: backend now runs from `backend/.venv` (added `.venv/` to `.gitignore`). Added `.claude/launch.json` with `backend` and `frontend` configs for the desktop app's preview.

### 2026-11-27 (cloud)
- Added `CLAUDE.md` (auto-loaded context for Claude Code, cloud and local) and this `PROGRESS.md`.
- Fixed the run command in `backend/README.md` (`python -m uvicorn app.main:app` from `backend/`).
- `.gitignore`: now ignores `data/*.db` and `*.tsbuildinfo`. Committed `frontend/package-lock.json`.
- Verified that the frontend typechecks and builds.

### 2026-11-27 (cloud), earlier
- Scrapped the old AI-analysis app and rebuilt it as **Workout Set Builder & Logger** (SQLite + FastAPI + Next.js).
- Owner decisions: SQLite, exercise categories, a built-in timer, intentional rest days, streaks.
- Streak changed to **lenient mode** (rest days keep the streak).
- Wrote `DESIGN_SYSTEM_PROMPT.md` (brief for generating a design system).
- Pushed via the owner's local machine because the cloud session had no GitHub push credentials (commit `069c510`).
