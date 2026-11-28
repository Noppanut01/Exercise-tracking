/**
 * TypeScript type definitions for Workout Logger API
 */

export type ExerciseCategory = "strength" | "cardio" | "flexibility" | "sports" | "other";
export type ExerciseType = "reps" | "time";

// ==================== Exercise ====================

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  description?: string;
  created_at: string;
  /** Number of sets that use this exercise. */
  set_count: number;
  /** How-to picture file names (see api.mediaUrl). Two or more frames play as an animation. */
  images: string[];
  /** "upload" or "library:<free-exercise-db id>". */
  image_source?: string | null;
}

/** A search hit in the free-exercise-db picture library. Image URLs are previews on GitHub. */
export interface LibraryExercise {
  id: string;
  name: string;
  category?: string;
  equipment?: string | null;
  images: string[];
}

export interface ExerciseCreate {
  name: string;
  category: ExerciseCategory;
  description?: string;
}

export interface ExerciseUpdate {
  name?: string;
  category?: ExerciseCategory;
  description?: string;
}

// ==================== Set Exercise ====================

export interface SetExercise {
  id: string;
  exercise_id: string;
  exercise: Exercise;
  order: number;
  type: ExerciseType;
  reps?: number;
  sets?: number;
  duration_seconds?: number;
  /** Rest between sets (reps-based). */
  rest_seconds?: number;
  /** Rest after this exercise, before the next one. */
  rest_after_seconds?: number;
  notes?: string;
}

export interface SetExerciseCreate {
  exercise_id: string;
  order: number;
  type: ExerciseType;
  /** null = not used by this type */
  reps?: number | null;
  sets?: number | null;
  duration_seconds?: number | null;
  rest_seconds?: number | null;
  rest_after_seconds?: number;
  notes?: string;
}

// ==================== Workout Set ====================

export interface WorkoutSet {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
  exercises: SetExercise[];
}

export interface WorkoutSetSummary {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
  exercise_count: number;
  /** Estimated duration (work + rests), reps at ~3s each. */
  est_seconds: number;
  times_done: number;
  /** Distinct exercise categories in set order. */
  categories: ExerciseCategory[];
}

export interface SetCreate {
  name: string;
  description?: string;
  exercises: SetExerciseCreate[];
}

export interface SetUpdate {
  name?: string;
  description?: string;
  exercises?: SetExerciseCreate[];
}

// ==================== Workout Log ====================

export interface WorkoutLogSetCreate {
  set_id: string;
  notes?: string;
}

export interface WorkoutLogSet {
  id: string;
  set_id: string;
  set_name: string;
  completed_at: string;
  notes?: string;
}

/** Something done away from the app (a run, a game), logged by hand. Counts like a completed set. */
export interface Activity {
  id: string;
  exercise_id?: string | null;
  /** Copied when logged, so it survives renames and deletes. */
  exercise_name: string;
  category: ExerciseCategory;
  duration_seconds: number;
  distance_km?: number | null;
  notes?: string | null;
  created_at: string;
}

export interface ActivityCreate {
  exercise_id: string;
  duration_minutes: number;
  distance_km?: number | null;
  notes?: string;
}

export interface WorkoutLog {
  id: string;
  date: string;
  is_rest_day: boolean;
  rest_day_note?: string;
  created_at: string;
  completed_sets: WorkoutLogSet[];
  activities: Activity[];
}

export interface WorkoutLogCreate {
  date: string;
  is_rest_day: boolean;
  rest_day_note?: string;
  completed_sets: WorkoutLogSetCreate[];
}

export interface WorkoutLogUpdate {
  is_rest_day?: boolean;
  rest_day_note?: string;
  completed_sets?: WorkoutLogSetCreate[];
}

// ==================== Stats ====================

export interface WorkoutStats {
  total_workouts: number;
  current_streak: number;
  longest_streak: number;
  total_exercises: number;
  total_sets: number;
  most_used_sets: Array<{
    set_name: string;
    count: number;
  }>;
  workouts_this_month: number;
  workouts_this_week: number;
}
