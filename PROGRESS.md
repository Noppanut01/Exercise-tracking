# Progress

Shared log for cloud and local development. Update it in the same commit as the work.
Newest entries go at the top of the log. Keep "Next up" current.

## Status at a glance

| Area | Status |
|------|--------|
| Backend API (exercises, sets, logs, stats) | ✅ Done, manually tested |
| Streak logic (lenient mode) | ✅ Done, tested 5 scenarios plus an end-to-end API check |
| Frontend scaffold (Next 15, Tailwind, API client, types) | ✅ Done, `tsc` and `npm run build` pass |
| Dashboard page `/` | ✅ Built, loads against a live backend (empty DB) |
| Timer component | ✅ Built, not used by any page yet |
| Exercises page `/exercises` | ✅ Done, tested in browser (add, edit, delete, duplicate-name error, filter, mobile) |
| Sets page `/sets` (list + builder) | ⏳ Not started (404s) |
| Workout session `/sets/[id]/start` | ⏳ Not started |
| History page `/history` (calendar + log a day) | ⏳ Not started (404s) |
| Deployment | ⏳ None. The old Railway configs were deleted in the rebuild |
| Automated tests | ⏳ None |

## Next up (in order)
1. **Sets page**: list sets, plus a builder (reorder exercises, Reps/Time toggle, reps/sets/duration/rest inputs).
2. **Workout session**: auto-advance for time-based exercises, manual Done → rest → Start for reps-based ones. On finish, log the set to today's log (`POST /logs`, or `PUT /logs/{date}` if today exists). See the timer rules in `CLAUDE.md`.
3. **History page**: month calendar (workout, rest, missed, today), tap a day to log or edit, and a rest-day toggle.
4. Deployment (Railway or similar; needs a persistent volume for `data/workout.db`).

## Known issues / tech debt
- `GET /logs/stats/summary`: `total_exercises` actually counts completed-set log entries (misnamed). `workouts_this_week`/`workouts_this_month` count any non-rest log, even one with no sets, so they're inconsistent with `total_workouts`.
- Saving a log is all-or-nothing: `PUT /logs/{date}` replaces the whole `completed_sets` list. The workout session must send the existing sets plus the new one.
- Dashboard "today" uses `new Date().toISOString()` (UTC), so around midnight in Thailand (UTC+7) it can show the wrong day. Use a local date instead.
- `Timer.tsx` creates a new `AudioContext` on every beep.
- Exercise routes are defined at `/exercises/`, the client calls `/exercises`, so every call goes through a 307 redirect. Works (incl. POST/PUT), but could be tidied.
- No root `README.md` or `frontend/README.md`.

## Log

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
