# Workout Logger — Claude working notes

Read this first, then `PROGRESS.md`. Work happens both in Claude Code on the web (cloud) and on a local machine, so **`PROGRESS.md` is the shared source of truth** for what's done and what's next.

## What the app is
A single-user web app to:
1. Keep an **exercise library** (category: strength, cardio, flexibility, sports, other).
2. Build **sets/routines** from exercises. Each exercise in a set is either:
   - **reps**: `reps` × `sets`, with `rest_seconds` between sets
   - **time**: `duration_seconds`
   - Plus `rest_after_seconds` (rest before the next exercise) and optional `notes`.
3. **Log each day** as a workout day (one or more completed sets, or an **activity** logged by hand: a run, a badminton game, with time, optional distance and a note) or a **planned rest day**.
4. Track **streaks** and stats.
5. Run a set in a **workout session** with a built-in timer (see the timer rules below).

The full product spec is in `CONTEXT.md`. The design system lives in `design-system/` (see **UI rules** below); `DESIGN_SYSTEM_PROMPT.md` is the brief it was generated from.

## Product rules (decided by the owner — don't change without asking)
- **Streak = lenient mode**: a workout day (a completed set **or a hand-logged activity**, owner 2026-11-29) adds +1, a logged rest day keeps the streak but doesn't add to it, and a day with no log (or a non-rest log with nothing in it) breaks it. An unlogged *today* doesn't break the streak. Implemented in `calculate_streaks()` in `backend/app/routers/logs.py`.
- **Workout session timer behavior**:
  - Time-based exercise: a 3-second **Get ready** countdown first (owner, 2026-11-29), then the countdown starts **automatically** and moves on by itself when done. A **Restart** button starts that exercise over (get-ready included).
  - Reps-based exercise: the user taps **Done** after each set. Rest then counts down automatically, and the user taps to **start the next set**. Never auto-advance a reps exercise.
  - Rest periods always count down automatically.
- Single user. One password sign-in (owner, 2026-12-08), Postgres on Neon.
- The owner communicates in Thai. Reply in Thai unless asked otherwise.

## Stack and layout
One Next.js app on **Netlify** with Postgres on **Neon** (since 2026-12-08; the old FastAPI/SQLite backend and the Mac/Tailscale/Railway setups are gone). Everything is in `frontend/`.
- `frontend/app/**`: pages. `frontend/app/api/**/route.ts`: the API (Netlify Functions), same paths and JSON shapes as the old FastAPI app (`/api/exercises`, `/api/sets`, `/api/logs`, `/api/logs/{date}/activities`, `/api/logs/stats/summary`, `/api/library/search`, `/api/media/{name}`, `/api/backup`, `/api/auth/*`, `/api/health`). Errors are `{"detail": "..."}`.
- `frontend/lib/server/`: server-only data layer.
  - `db.ts`: Postgres (Neon) through a `pg.Pool` on `DATABASE_URL`; `q`/`one`/`tx` helpers with `$1` params. (Netlify Database isn't available on the owner's Netlify plan; don't add `@netlify/database`, its presence makes Netlify try to provision one and fail the build.)
  - `exercises.ts`, `sets.ts`, `logs.ts` (streaks + stats: `calculateStreaks`), `media.ts` (Netlify Blobs store `media`, region `ap-southeast-1` on every call), `library.ts` (free-exercise-db), `backup.ts` (JSON export, restore into an empty app only), `clock.ts` ("today" in `APP_TZ`, default Asia/Bangkok; never use the server's date), `http.ts` (route wrapper + validators).
- Schema: SQL files in `frontend/db/migrations/`, applied in name order by `frontend/scripts/migrate.mjs` at the start of every Netlify build (tracked in `schema_migrations`). Never edit an applied file; add a new one.
- Sign-in: `frontend/lib/auth.ts` + `frontend/middleware.ts`. One password in `APP_PASSWORD`; a signed 30-day `wl_session` cookie (HMAC keyed from the password). No `APP_PASSWORD` = sign-in off (local dev). `/login` page, sign out on `/data` (Your data).
- `lib/api.ts`: typed client for `/api` (redirects to `/login` on 401). `types/index.ts` is the API contract; keep server code and types in sync.
- `components/ui/`: design-system primitives (one per file). `components/ui/icons.ts` is generated from `design-system/icons/` by `node scripts/gen-icons.mjs` (run from `frontend/`).
- `public/fonts/`: copies of `design-system/fonts/` (tokens.css loads them from `/fonts/`).
- Workout session: `app/sets/[id]/start/page.tsx` + `lib/session.ts` (flattens a set into work/rest steps). Timer UI is `ui/CircularTimer`.
- `scripts/export_sqlite_backup.py`: old SQLite data → backup JSON. `scripts/seed_workouts.py`: warm-up/cool-down and workout sets, against `netlify dev`.

## UI rules (design system)

This project has a design system in `design-system/`. Every UI change in `frontend/` MUST follow it.
If anything here conflicts with your defaults or with an older pattern in the codebase, this section wins.

### Before writing any UI code
1. Read `design-system/README.md` (brand book: voice, colour meaning, type, spacing, touch targets, motion, accessibility).
2. Read `design-system/components/<Name>.md` for every component you will build or change.
3. Open `design-system/previews/<Name>.html` (styled by `design-system/reference.css`) as the visual reference.
   Match its layout, sizes and states, but implement with Tailwind utilities. Do NOT copy `wl-*` classes.
4. For a full screen, follow `design-system/previews/Screen*.html` and its `.md`.
5. If the system doesn't cover a decision (a new colour, size or pattern), STOP and ask the owner. Never invent values.

### Stack
- Next.js App Router + TypeScript + Tailwind CSS 3.4.
- Tokens are CSS variables from `design-system/tokens.css`, imported in `app/globals.css`.
- `tailwind.config.ts` maps every utility to those variables.
- Theme: `data-theme="light" | "dark"` on `<html>`. Never use `dark:` variants.

### Tokens: use these, nothing else
| Need | Use | Never |
|---|---|---|
| Colour | `bg-surface`, `bg-surface-raised`, `text-ink`, `text-ink-muted`, `bg-primary text-on-primary`, `bg-rest-soft text-on-rest-soft`, `text-streak`, `text-danger`, `bg-cat-cardio-soft text-cat-cardio`… | hex values, `gray-500`, `blue-600`, `white`, `black` |
| Spacing | `p-4`, `gap-3`, `px-5` (mapped to `space-*`) | arbitrary values like `p-[18px]` |
| Radius | `rounded-sm/md/lg/xl/full` | `rounded-[10px]` |
| Shadow | `shadow-1/2/3` | Tailwind default shadows |
| Type | `text-body`, `text-small`, `text-label`, `text-caption`, `text-heading`, `text-title`, `text-button`, `text-button-xl`, `text-num-timer`, `text-num-hero`, `text-num-stat` | `text-sm`, `text-xl`, custom font sizes |
| Size | `h-tap-min` (44), `h-tap-comfy` (48), `h-tap-session` (64), `min-h-tap-session-xl` (88) | buttons or controls under 44px |
| Motion | `duration-fast/base/slow`, `ease-standard/enter/exit/spring` | ad-hoc durations |

### Hard rules
- **Touch targets:** ≥44px everywhere, ≥64px for every control in the workout session, and exactly one SessionButton (88px) per session state.
- **One primary button per view.** Destructive actions go only inside a ConfirmDialog.
- **Colour has fixed meanings:** `primary` = done/brand, `rest` = planned rest day, `streak` = flame, `warning` = today pending, `danger` = errors/destructive only (never a missed day), `timer-urgent` = last 10s of a countdown only, `cat-*` = exercise category only.
- **Never rely on colour alone:** pair it with an icon, a word, or a fill or border style.
- **Icons:** inline SVGs from `design-system/icons/` with `currentColor`, via one `<Icon name="…" />` component. No emoji, no icon libraries.
- **Numbers that change** (timer, reps, stats) use `tabular-nums`.
- **Thai + English:** keep token line heights, no `uppercase` or `tracking-*` on text that may be Thai, never truncate button labels.
- **Copy:** calm, short, never shaming. Rest days and an unlogged today are not failures. No exclamation marks.
- **Accessibility:** focus ring = `outline-focus outline-focus-ring outline-offset-2` (never remove it). Icon-only buttons need `aria-label`. Timer uses `role="timer"`, progress uses `role="progressbar"`, steppers use `role="spinbutton"`, the segmented control is a `radiogroup`.
- **Reduced motion:** wrap pulse, bump and slide animations in `motion-safe:`.

### Code structure
- Primitives go in `frontend/components/ui/<Name>.tsx`, one component per file, named exactly as in `design-system/components/` (Button, SessionButton, IconButton, Input, NumberStepper, SegmentedControl, CategoryChip, StreakBadge, StatTile, TodayCard, CircularTimer, CalendarDay, BottomSheet, ConfirmDialog, Toast…).
- Props follow the "Consumer provides" section of each component's `.md`. Include variants and the states disabled, loading and error.
- Screens compose these primitives; no one-off styled markup inside pages.
- Reuse an existing `components/ui/*` before creating a new one.

### Done checklist (verify before saying a task is finished)
- [ ] No hex colours, Tailwind default palette or arbitrary values in the diff (`grep -nE "#[0-9a-fA-F]{3,6}|gray-|blue-|\[[0-9]+px\]"`).
- [ ] Renders correctly with `data-theme="light"` and `data-theme="dark"`.
- [ ] Every interactive element is ≥44px (≥64px in the session) and keyboard focusable with a visible ring.
- [ ] Looks right with Thai text as well as English.
- [ ] Compared against the matching `design-system/previews/*.html`, ideally with a Playwright screenshot of both.

### Off-limits
Do not read or edit `.env*`, `appsettings*.json`, `web.config` or any config containing secrets. Ask the owner if you need a value from them.

## Deploy
Netlify project `workout-logger-np` (base `frontend` via the root `netlify.toml`). Env vars `APP_PASSWORD`, `DATABASE_URL`. Steps, data move and backup: `DEPLOY.md`.

## Run locally
```bash
npm i -g netlify-cli              # once
cd frontend && npm install
# frontend/.env.local: DATABASE_URL=<Neon dev branch> (never the production branch)
node --env-file=.env.local scripts/migrate.mjs
netlify dev                       # http://localhost:8888 (Next + local Blobs)
```
Then restore a backup on **Your data**, or seed with `python3 scripts/seed_workouts.py http://localhost:8888/api`.

## Checks before committing
- `cd frontend && npx tsc --noEmit && npm run build`
- API changes: curl the routes on `netlify dev` (no test suite yet).
- UI changes: actually open the page in a browser.

## Git workflow (cloud + local)
- The working branch is `claude/read-context-md-m0fcE`. `main` is what goes live (Netlify deploys every push to it), so merge into `main` only when a change is ready. `dev` still holds the **old** AI-analysis app.
- Always `git pull` before starting and push when you stop, so the other environment sees the work.
- **Update `PROGRESS.md` in the same commit** as the work it describes (what you did, what's next, any gotchas).
- Cloud sessions sometimes can't push (no GitHub credentials). If that happens, say so clearly rather than leaving the work silently unpushed.
