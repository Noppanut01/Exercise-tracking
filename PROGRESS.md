# Progress

Shared log for cloud and local development. Update it in the same commit as the work.
Newest entries go at the top of the log. Keep "Next up" current.

## Status at a glance

| Area | Status |
|------|--------|
| Backend API (exercises, sets, logs, stats) | ✅ Rewritten 2026-12-08 as Next.js route handlers (`frontend/app/api`, `frontend/lib/server`) on Neon Postgres + Netlify Blobs; same paths and JSON as the old FastAPI app (25 endpoints compared against it) |
| Sign-in | ✅ One password (`APP_PASSWORD`), `/login`, 30-day signed cookie, sign out on Your data |
| Backup / restore | ✅ Your data page: download one JSON file; restore into an empty app. `scripts/export_sqlite_backup.py` converts the old SQLite data |
| Streak logic (lenient mode) | ✅ Done, tested 5 scenarios plus an end-to-end API check |
| Frontend (Next 15, Tailwind, API client, types) | ✅ Done, `tsc` and `npm run build` pass |
| Design system (`design-system/`) wired into frontend | ✅ Tokens, Tailwind theme, fonts, `<Icon>`, primitives in `components/ui/`, AppShell (tab bar / top nav) |
| Dashboard page `/` | ✅ Rebuilt on the design system (Today card 3 states, Rest button works, stat tiles, last 5 days) |
| Exercises page `/exercises` | ✅ Rebuilt on the design system (filter chips, add/edit sheet, overflow → confirm delete, empty state, "Used in N sets") |
| Sets page `/sets` (list + builder) | ✅ List of SetCards, `/sets/new` and `/sets/[id]` editor (reorder by drag or keyboard, Reps/Time, steppers, notes, remove with Undo, delete set) |
| Workout session `/sets/[id]/start` | ✅ CircularTimer / SessionButton / ProgressBar; time auto-advances, reps wait for Done and Start next set, rests auto; finish → Log to today |
| History page `/history` (calendar + log a day) | ✅ Month calendar with streak chain, legend, month totals; day sheet to switch Workout/Rest, add/remove sets, rest note, clear a day |
| Exercise pictures | ✅ Upload your own (photo/GIF) or pick from free-exercise-db; thumbnails in lists, picture shown right away in the session (small 160px timer beside it), Next-card thumbnail |
| Hand-logged activities | ✅ "Log activity" on the Today card (run, badminton…): pick or create an exercise, time, optional km, note. Counts as a workout day |
| Deployment | 🟡 Netlify project `workout-logger-np` created, `APP_PASSWORD` set. Netlify Database refused (legacy plan) → switched to Neon. ⏳ Owner adds `DATABASE_URL`, then deploy. Old Mac/Tailscale setup still running until the data is moved |
| Automated tests | ⏳ None |

## Next up (in order)
1. **Owner:** Neon free project (Singapore), pooled connection string → Netlify env var `DATABASE_URL` on `workout-logger-np` (`DEPLOY.md`).
2. Deploy, then check: `/api/health`, sign-in, an API 404 passes through (not 405).
3. Move the data: `python3 scripts/export_sqlite_backup.py` → Your data → Restore.
4. Optional: link the GitHub repo on the Netlify project for automatic deploys.
5. Retire the Mac setup: `~/WorkoutLogger/app/deploy/home/workout-logger.sh uninstall`, `tailscale serve --https=443 off`, then uninstall Tailscale if wanted. Keep `~/WorkoutLogger/data` until the restore is confirmed.

## Known issues / tech debt
- `GET /logs/stats/summary`: `total_exercises` actually counts completed-set log entries (misnamed).
- Saving a log is all-or-nothing: `PUT /logs/{date}` replaces the whole `completed_sets` list. The workout session must send the existing sets plus the new one.
- Session state lives only in the page: a reload or leaving mid-set starts over. Nothing is saved until **Log to today**.
- Session beep needs a first tap to unlock audio (browser autoplay rules); a time-based exercise that starts the set beeps silently on iOS until then. Vibration + screen change always happen.
- Re-logging today with `PUT` resets `completed_at` of the earlier entries (the whole list is replaced).
- Theme follows the system only; there's no in-app light/dark override yet (README asks for one).
- BottomSheet has no swipe-down-to-close yet (scrim tap, Escape and Close work).
- Deleting a set also deletes its `WorkoutLogSet` rows (cascade), so past days can lose their sets and the streak can change. The confirm dialog says so.
- No root `README.md` or `frontend/README.md` (deploy steps are in `DEPLOY.md`).
- `rest_seconds`/`rest_after_seconds` default to 60 when a set row omits them (old Pydantic behaviour, kept on purpose).
- `netlify dev` turns API 404s on POST into 405 (it retries static fallbacks). Dev only.
- Netlify Blobs `get()` on a missing key hangs under `netlify dev`; `getMedia` checks `getMetadata()` first.
- Local dev needs a Postgres in `DATABASE_URL` (a Neon dev branch); `netlify dev` no longer provides one.
- Null fields are now omitted from API JSON instead of sent as `null`; the frontend treats both the same.
- Restore is all-or-nothing into an empty app; pictures are written first, so a failed restore can leave unused blobs (harmless).
- History loads every log (`GET /logs?limit=5000`) to compute "streak day N" per day. Fine for one user; page it by month if it ever gets slow.
- The day note on History is the rest-day note only (`rest_day_note`). Workout days have per-set notes (set from the session), shown read-only in the day sheet.

## Log

### 2026-12-08 (local), Netlify Database refused → Neon; Next.js 15.5
- Created Netlify project `workout-logger-np` via the Netlify MCP; owner set `APP_PASSWORD` (generated locally with `openssl rand`, never shared). Deploys were done by uploading a fresh `git clone` (so `data/`, `.venv` etc. never leave the machine). Added a repo-root `netlify.toml` (`base = "frontend"`), because a project created via API has no base directory.
- Both deploys failed in "Netlify Database setup": `createSiteDatabase` → `403 database feature not available for this account` (team still on the legacy plan, even after the owner tried to switch). Owner chose Neon (free).
- Removed `@netlify/database` (its presence triggers provisioning). `lib/server/db.ts` now uses `DATABASE_URL`. Migrations moved to `frontend/db/migrations/`, applied by `scripts/migrate.mjs` (tracks `schema_migrations`, one transaction per file) at the start of the Netlify build command.
- Upgraded Next.js 15.1.6 → 15.5.29 (Netlify's build log flagged 15.1.6 as having a security vulnerability).
- Re-tested against an embedded local Postgres (`@netlify/database-dev`, scratch only): migrate runs once then reports up to date; restore of the real backup; 19 read endpoints identical to the old app; 29/31 write checks (same 2 dev-proxy quirks); signed-in requests with the cookie. `tsc` + `next build` pass.

### 2026-12-08 (local), moved to Netlify: one Next.js app, Postgres, Blobs, sign-in
- Owner stopped using Tailscale and chose Netlify with a single-person login, and agreed to change the backend stack. Railway's trial had expired; Netlify can't run Python or keep a SQLite file.
- New: the API as Next.js route handlers in `frontend/app/api/**` over `frontend/lib/server/*` (Netlify Database via `pg` on `getConnectionString()`, Netlify Blobs store `media` in ap-southeast-1). Schema in `frontend/netlify/database/migrations/20261208120000_initial_schema.sql` (text UUID ids kept so old data imports unchanged). Streak/stat rules ported 1:1 (`calculateStreaks`).
- Sign-in: `lib/auth.ts` (Web Crypto HMAC, cookie `wl_session`, 30 days, HttpOnly/Secure/SameSite=Lax, keyed from `APP_PASSWORD`), `middleware.ts` (pages → `/login?next=`, API → 401), `/login` page, `/api/auth/{login,logout,me}`, 0.8 s delay on a wrong password. `lib/api.ts` sends you to `/login` on 401. AppShell hides navigation on `/login`.
- Your data page (`/data`, linked from Home): download backup (`GET /api/backup`, JSON incl. base64 pictures), restore (`POST /api/backup`, empty app only), sign out.
- `scripts/export_sqlite_backup.py`: old `~/WorkoutLogger/data` → backup JSON (enum names lower-cased, UTC timestamps).
- Removed: `backend/` (FastAPI), `deploy/home/`, Railway configs, Dockerfiles, the `/api` proxy route, `output: "standalone"`. `frontend/netlify.toml` (base directory `frontend` is set on the Netlify site; a root netlify.toml with `base` confused the CLI).
- Tested on `netlify dev` with the real data restored locally: all 25 read endpoints identical to the old API (ignoring null vs missing and timestamp format), 29/31 write-path checks pass (the 2 "failures" are the dev-only 404 → 405/422 proxy quirk), sign-in flow by curl and in the browser at phone size (redirect with `next`, wrong password message, cookie flags, tampered cookie 401, sign out), backup download 34 exercises / 6 sets / 9 days / 52 pictures, images served from Blobs. `tsc` + `next build` pass.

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
