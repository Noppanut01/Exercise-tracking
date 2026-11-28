# Progress

Shared log for cloud and local development. Update it in the same commit as the work.
Newest entries go at the top of the log. Keep "Next up" current.

## Status at a glance

| Area | Status |
|------|--------|
| Backend API (exercises, sets, logs, stats) | ✅ Done, manually tested |
| Streak logic (lenient mode) | ✅ Done, tested 5 scenarios plus an end-to-end API check |
| Frontend scaffold (Next 15, Tailwind, API client, types) | ✅ Done, `tsc` and `npm run build` pass |
| Design system (`design-system/`) wired into frontend | ✅ Tokens, Tailwind theme, fonts, `<Icon>`, primitives in `components/ui/`, AppShell (tab bar / top nav) |
| Dashboard page `/` | ✅ Rebuilt on the design system (Today card 3 states, Rest button works, stat tiles, last 5 days) |
| Timer component | ⚠️ Old `components/Timer.tsx` predates the design system; build `ui/CircularTimer` for the session |
| Exercises page `/exercises` | ✅ Rebuilt on the design system (filter chips, add/edit sheet, overflow → confirm delete, empty state, "Used in N sets") |
| Sets page `/sets` (list + builder) | ✅ List of SetCards, `/sets/new` and `/sets/[id]` editor (reorder by drag or keyboard, Reps/Time, steppers, notes, remove with Undo, delete set) |
| Workout session `/sets/[id]/start` | ⏳ Not started |
| History page `/history` (calendar + log a day) | ⏳ Not started (404s) |
| Deployment | ⏳ None. The old Railway configs were deleted in the rebuild |
| Automated tests | ⏳ None |

## Next up (in order)
1. **Workout session**: auto-advance for time-based exercises, manual Done → rest → Start for reps-based ones. Use `rest_seconds` between sets (reps) and `rest_after_seconds` before the next exercise (skip after the last). Build `ui/CircularTimer`, `ui/SessionButton`, `ui/ProgressBar` from the design system. The Start button already links to `/sets/{id}/start`. On finish, log the set to today's log (`POST /logs`, or `PUT /logs/{date}` if today exists). See the timer rules in `CLAUDE.md`.
2. **History page**: month calendar (workout, rest, missed, today), tap a day to log or edit, and a rest-day toggle.
3. Deployment (Railway or similar; needs a persistent volume for `data/workout.db`).

## Known issues / tech debt
- `GET /logs/stats/summary`: `total_exercises` actually counts completed-set log entries (misnamed). `workouts_this_week`/`workouts_this_month` count any non-rest log, even one with no sets, so they're inconsistent with `total_workouts`.
- Saving a log is all-or-nothing: `PUT /logs/{date}` replaces the whole `completed_sets` list. The workout session must send the existing sets plus the new one.
- `Timer.tsx` creates a new `AudioContext` on every beep (and is off-system; replace it).
- Theme follows the system only; there's no in-app light/dark override yet (README asks for one).
- BottomSheet has no swipe-down-to-close yet (scrim tap, Escape and Close work).
- Exercise routes are defined at `/exercises/`, the client calls `/exercises`, so every call goes through a 307 redirect. Works (incl. POST/PUT), but could be tidied.
- Deleting a set also deletes its `WorkoutLogSet` rows (cascade), so past days can lose their sets and the streak can change. The confirm dialog says so.
- `rest_seconds` column default (60) still fills in when a Time exercise sends null. Harmless: nothing reads it for Time.
- No root `README.md` or `frontend/README.md`.

## Log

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
