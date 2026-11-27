# Workout Logger — Claude working notes

Read this first, then `PROGRESS.md`. Work happens both in Claude Code on the web (cloud) and on a local machine, so **`PROGRESS.md` is the shared source of truth** for what's done and what's next.

## What the app is
A single-user web app to:
1. Keep an **exercise library** (category: strength, cardio, flexibility, sports, other).
2. Build **sets/routines** from exercises. Each exercise in a set is either:
   - **reps**: `reps` × `sets`, with `rest_seconds` between sets
   - **time**: `duration_seconds`
   - Plus `rest_seconds` (rest before the next exercise) and optional `notes`.
3. **Log each day** as a workout day (one or more completed sets) or a **planned rest day**.
4. Track **streaks** and stats.
5. Run a set in a **workout session** with a built-in timer (not built yet, see below).

The full product spec is in `CONTEXT.md`. The design brief for a design system is in `DESIGN_SYSTEM_PROMPT.md`.

## Product rules (decided by the owner — don't change without asking)
- **Streak = lenient mode**: a workout day adds +1, a logged rest day keeps the streak but doesn't add to it, and a day with no log (or a non-rest log with no sets) breaks it. An unlogged *today* doesn't break the streak. Implemented in `calculate_streaks()` in `backend/app/routers/logs.py`.
- **Workout session timer behavior**:
  - Time-based exercise: the countdown starts **automatically** and moves on by itself when done.
  - Reps-based exercise: the user taps **Done** after each set. Rest then counts down automatically, and the user taps to **start the next set**. Never auto-advance a reps exercise.
  - Rest periods always count down automatically.
- No auth, single user, SQLite.
- The owner communicates in Thai. Reply in Thai unless asked otherwise.

## Stack and layout
- `backend/`: FastAPI + SQLAlchemy 2 + SQLite (Python 3.11+)
  - `app/main.py` creates the app, CORS, and runs `init_db()` (auto-creates tables)
  - `app/models.py`: Exercise, Set, SetExercise, WorkoutLog, WorkoutLogSet
  - `app/schemas.py`: Pydantic v2 schemas
  - `app/routers/`: `exercises.py`, `sets.py`, `logs.py` (logs also has `GET /logs/stats/summary`)
  - The DB file is `$DATABASE_DIR/workout.db`. The default `../data` resolves to `<repo>/data/workout.db` when run from `backend/`. It's gitignored.
- `frontend/`: Next.js 15 (App Router) + React 19 + TypeScript + Tailwind 3
  - `lib/api.ts`: typed API client (`NEXT_PUBLIC_API_URL`, default `http://localhost:8000`)
  - `types/index.ts` mirrors the backend schemas. Keep both in sync when changing the API.
  - `components/Timer.tsx`: circular countdown with a beep (not used by any page yet)

## Run locally
```bash
# Backend (terminal 1)
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload       # http://localhost:8000/docs

# Frontend (terminal 2)
cd frontend
npm install
npm run dev                                   # http://localhost:3000
```
Run uvicorn from `backend/` as `app.main:app`. `cd app && python main.py` fails, because the imports are `from app...`.

## Checks before committing
- Backend: start the server and hit `/docs` or curl the endpoints you touched. There's no test suite yet.
- Frontend: `cd frontend && npx tsc --noEmit && npm run build`
- For UI changes, actually open the page in a browser.

## Git workflow (cloud + local)
- The active branch is `claude/read-context-md-m0fcE`. `main` and `dev` still hold the **old** AI-analysis version of the app.
- Always `git pull` before starting and push when you stop, so the other environment sees the work.
- **Update `PROGRESS.md` in the same commit** as the work it describes (what you did, what's next, any gotchas).
- Cloud sessions sometimes can't push (no GitHub credentials). If that happens, say so clearly rather than leaving the work silently unpushed.
