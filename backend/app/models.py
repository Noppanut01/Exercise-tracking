"""SQLAlchemy database models."""

from sqlalchemy import Column, String, Integer, Boolean, Text, DateTime, ForeignKey, Enum, Date, Float
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
import json
import uuid

from app.database import Base


def generate_uuid():
    """Generate UUID as string."""
    return str(uuid.uuid4())


class ExerciseCategory(str, enum.Enum):
    """Exercise category enum."""
    STRENGTH = "strength"
    CARDIO = "cardio"
    FLEXIBILITY = "flexibility"
    SPORTS = "sports"
    OTHER = "other"


class ExerciseType(str, enum.Enum):
    """Exercise type in a set - reps or time based."""
    REPS = "reps"
    TIME = "time"


class Exercise(Base):
    """Exercise model - individual exercise like push-ups, running, etc."""
    __tablename__ = "exercises"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String(200), nullable=False, unique=True)
    category = Column(Enum(ExerciseCategory), nullable=False, default=ExerciseCategory.OTHER)
    description = Column(Text, nullable=True)
    # How-to pictures: JSON list of file names in MEDIA_DIR. Two or more frames play as an animation.
    image_files = Column(Text, nullable=True)
    # Where they came from: "upload" or "library:<free-exercise-db id>".
    image_source = Column(String(200), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    set_exercises = relationship("SetExercise", back_populates="exercise", cascade="all, delete-orphan")

    @property
    def set_count(self) -> int:
        """Number of distinct sets that use this exercise."""
        return len({se.set_id for se in self.set_exercises})

    @property
    def images(self) -> list[str]:
        return json.loads(self.image_files) if self.image_files else []


class Set(Base):
    """Set/Routine model - collection of exercises."""
    __tablename__ = "sets"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String(200), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    set_exercises = relationship("SetExercise", back_populates="set", cascade="all, delete-orphan", order_by="SetExercise.order")
    workout_log_sets = relationship("WorkoutLogSet", back_populates="set", cascade="all, delete-orphan")


class SetExercise(Base):
    """Many-to-many relationship between Sets and Exercises with configuration."""
    __tablename__ = "set_exercises"

    id = Column(String, primary_key=True, default=generate_uuid)
    set_id = Column(String, ForeignKey("sets.id", ondelete="CASCADE"), nullable=False)
    exercise_id = Column(String, ForeignKey("exercises.id", ondelete="CASCADE"), nullable=False)
    order = Column(Integer, nullable=False, default=0)

    # Type: reps or time
    type = Column(Enum(ExerciseType), nullable=False)

    # For reps-based exercises
    reps = Column(Integer, nullable=True)
    sets = Column(Integer, nullable=True)

    # For time-based exercises
    duration_seconds = Column(Integer, nullable=True)

    # Rest between sets (reps-based only)
    rest_seconds = Column(Integer, nullable=True, default=60)

    # Rest after this exercise, before the next one (both types; ignored for the last exercise)
    rest_after_seconds = Column(Integer, nullable=True, default=60)

    # Optional notes
    notes = Column(Text, nullable=True)

    # Relationships
    set = relationship("Set", back_populates="set_exercises")
    exercise = relationship("Exercise", back_populates="set_exercises")


class WorkoutLog(Base):
    """Daily workout log."""
    __tablename__ = "workout_logs"

    id = Column(String, primary_key=True, default=generate_uuid)
    date = Column(Date, nullable=False, unique=True)
    is_rest_day = Column(Boolean, nullable=False, default=False)
    rest_day_note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    workout_log_sets = relationship("WorkoutLogSet", back_populates="log", cascade="all, delete-orphan", order_by="WorkoutLogSet.completed_at")
    activities = relationship("Activity", back_populates="log", cascade="all, delete-orphan", order_by="Activity.created_at")


class WorkoutLogSet(Base):
    """Many-to-many relationship between WorkoutLogs and Sets."""
    __tablename__ = "workout_log_sets"

    id = Column(String, primary_key=True, default=generate_uuid)
    log_id = Column(String, ForeignKey("workout_logs.id", ondelete="CASCADE"), nullable=False)
    set_id = Column(String, ForeignKey("sets.id", ondelete="CASCADE"), nullable=False)
    completed_at = Column(DateTime(timezone=True), server_default=func.now())
    notes = Column(Text, nullable=True)

    # Relationships
    log = relationship("WorkoutLog", back_populates="workout_log_sets")
    set = relationship("Set", back_populates="workout_log_sets")


class Activity(Base):
    """Something done away from the app (a run, a badminton game), logged by hand.

    Counts toward the day like a completed set. The exercise name is copied so the
    history survives if the exercise is later renamed or deleted.
    """
    __tablename__ = "activities"

    id = Column(String, primary_key=True, default=generate_uuid)
    log_id = Column(String, ForeignKey("workout_logs.id", ondelete="CASCADE"), nullable=False)
    exercise_id = Column(String, ForeignKey("exercises.id", ondelete="SET NULL"), nullable=True)
    exercise_name = Column(String(200), nullable=False)
    category = Column(Enum(ExerciseCategory), nullable=False, default=ExerciseCategory.OTHER)
    duration_seconds = Column(Integer, nullable=False)
    distance_km = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    log = relationship("WorkoutLog", back_populates="activities")
