"""Pydantic schemas for API validation."""

from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import date, datetime
from app.models import ExerciseCategory, ExerciseType


# ==================== Exercise Schemas ====================

class ExerciseBase(BaseModel):
    """Base exercise schema."""
    name: str = Field(..., min_length=1, max_length=200)
    category: ExerciseCategory = ExerciseCategory.OTHER
    description: Optional[str] = None


class ExerciseCreate(ExerciseBase):
    """Schema for creating an exercise."""
    pass


class ExerciseUpdate(BaseModel):
    """Schema for updating an exercise."""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    category: Optional[ExerciseCategory] = None
    description: Optional[str] = None


class Exercise(ExerciseBase):
    """Exercise response schema."""
    id: str
    created_at: datetime
    set_count: int = 0
    images: List[str] = []
    image_source: Optional[str] = None

    class Config:
        from_attributes = True


# ==================== SetExercise Schemas ====================

class SetExerciseBase(BaseModel):
    """Base set exercise configuration."""
    exercise_id: str
    order: int = 0
    type: ExerciseType

    # For reps-based
    reps: Optional[int] = Field(None, gt=0)
    sets: Optional[int] = Field(None, gt=0)

    # For time-based
    duration_seconds: Optional[int] = Field(None, gt=0)

    # Rest between sets (reps-based)
    rest_seconds: Optional[int] = Field(60, ge=0)
    # Rest after this exercise, before the next one
    rest_after_seconds: Optional[int] = Field(60, ge=0)
    notes: Optional[str] = None


class SetExerciseCreate(SetExerciseBase):
    """Schema for adding exercise to set."""
    pass


class SetExerciseInSet(SetExerciseBase):
    """Set exercise with full exercise details."""
    id: str
    exercise: Exercise

    class Config:
        from_attributes = True


# ==================== Set/Routine Schemas ====================

class SetBase(BaseModel):
    """Base set schema."""
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None


class SetCreate(SetBase):
    """Schema for creating a set with exercises."""
    exercises: List[SetExerciseCreate] = []


class SetUpdate(BaseModel):
    """Schema for updating a set."""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    exercises: Optional[List[SetExerciseCreate]] = None


class Set(SetBase):
    """Set response schema with exercises."""
    id: str
    created_at: datetime
    updated_at: datetime
    exercises: List[SetExerciseInSet] = []

    class Config:
        from_attributes = True


class SetSummary(SetBase):
    """Set summary without full exercise details."""
    id: str
    created_at: datetime
    updated_at: datetime
    exercise_count: int = 0
    est_seconds: int = 0
    times_done: int = 0
    categories: List[str] = []

    class Config:
        from_attributes = True


# ==================== WorkoutLog Schemas ====================

class WorkoutLogSetCreate(BaseModel):
    """Schema for logging a completed set."""
    set_id: str
    notes: Optional[str] = None


class WorkoutLogSetInLog(BaseModel):
    """Completed set in log with details."""
    id: str
    set_id: str
    set_name: str
    completed_at: datetime
    notes: Optional[str] = None

    class Config:
        from_attributes = True


class WorkoutLogCreate(BaseModel):
    """Schema for creating a workout log."""
    date: date
    is_rest_day: bool = False
    rest_day_note: Optional[str] = None
    completed_sets: List[WorkoutLogSetCreate] = []


class WorkoutLogUpdate(BaseModel):
    """Schema for updating a workout log."""
    is_rest_day: Optional[bool] = None
    rest_day_note: Optional[str] = None
    completed_sets: Optional[List[WorkoutLogSetCreate]] = None


class ActivityCreate(BaseModel):
    """An activity done away from the app, logged by hand."""
    exercise_id: str
    duration_minutes: int = Field(..., ge=1, le=1440)
    distance_km: Optional[float] = Field(None, gt=0, le=1000)
    notes: Optional[str] = None


class Activity(BaseModel):
    id: str
    exercise_id: Optional[str] = None
    exercise_name: str
    category: ExerciseCategory
    duration_seconds: int
    distance_km: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class WorkoutLog(BaseModel):
    """Workout log response schema."""
    id: str
    date: date
    is_rest_day: bool
    rest_day_note: Optional[str] = None
    created_at: datetime
    completed_sets: List[WorkoutLogSetInLog] = []
    activities: List[Activity] = []

    class Config:
        from_attributes = True


# ==================== Stats Schemas ====================

class WorkoutStats(BaseModel):
    """Workout statistics."""
    total_workouts: int
    current_streak: int
    longest_streak: int
    total_exercises: int
    total_sets: int
    most_used_sets: List[dict]  # [{set_name: str, count: int}]
    workouts_this_month: int
    workouts_this_week: int
