-- Workout Logger schema (ported from the SQLite/SQLAlchemy models in the old FastAPI backend).
-- Ids stay text UUIDs so a backup from the old app imports unchanged.

CREATE TABLE exercises (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name         TEXT NOT NULL UNIQUE,
  category     TEXT NOT NULL DEFAULT 'other'
               CHECK (category IN ('strength', 'cardio', 'flexibility', 'sports', 'other')),
  description  TEXT,
  -- How-to pictures: file names in the "media" blob store. Two or more frames animate.
  image_files  JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- "upload" or "library:<free-exercise-db id>"
  image_source TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sets (
  id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name        TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE set_exercises (
  id                 TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  set_id             TEXT NOT NULL REFERENCES sets(id) ON DELETE CASCADE,
  exercise_id        TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  "order"            INTEGER NOT NULL DEFAULT 0,
  type               TEXT NOT NULL CHECK (type IN ('reps', 'time')),
  reps               INTEGER,
  sets               INTEGER,
  duration_seconds   INTEGER,
  -- rest between sets (reps-based)
  rest_seconds       INTEGER,
  -- rest after this exercise, before the next one (ignored for the last)
  rest_after_seconds INTEGER,
  notes              TEXT
);
CREATE INDEX set_exercises_set_id_idx ON set_exercises (set_id);
CREATE INDEX set_exercises_exercise_id_idx ON set_exercises (exercise_id);

CREATE TABLE workout_logs (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  date          DATE NOT NULL UNIQUE,
  is_rest_day   BOOLEAN NOT NULL DEFAULT false,
  rest_day_note TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE workout_log_sets (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  log_id       TEXT NOT NULL REFERENCES workout_logs(id) ON DELETE CASCADE,
  set_id       TEXT NOT NULL REFERENCES sets(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes        TEXT
);
CREATE INDEX workout_log_sets_log_id_idx ON workout_log_sets (log_id);
CREATE INDEX workout_log_sets_set_id_idx ON workout_log_sets (set_id);

-- Hand-logged activities (a run, a game). The exercise name and category are copied so
-- history survives renames and deletes.
CREATE TABLE activities (
  id               TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  log_id           TEXT NOT NULL REFERENCES workout_logs(id) ON DELETE CASCADE,
  exercise_id      TEXT REFERENCES exercises(id) ON DELETE SET NULL,
  exercise_name    TEXT NOT NULL,
  category         TEXT NOT NULL DEFAULT 'other',
  duration_seconds INTEGER NOT NULL,
  distance_km      DOUBLE PRECISION,
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX activities_log_id_idx ON activities (log_id);
