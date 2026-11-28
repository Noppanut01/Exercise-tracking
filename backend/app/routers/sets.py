"""Workout sets/routines API endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import Set, SetExercise, Exercise, ExerciseType
from app.schemas import (
    Set as SetSchema,
    SetSummary,
    SetCreate,
    SetUpdate,
    SetExerciseInSet
)

router = APIRouter(prefix="/sets", tags=["sets"])

SECONDS_PER_REP = 3  # design-system SetCard: reps count at about 3s each


def estimate_seconds(set_exercises) -> int:
    """Work time + rest between sets + rest before the next exercise (not after the last)."""
    items = sorted(set_exercises, key=lambda se: se.order)
    total = 0
    for i, se in enumerate(items):
        if se.type == ExerciseType.REPS:
            n_sets = se.sets or 1
            total += n_sets * (se.reps or 0) * SECONDS_PER_REP
            total += max(n_sets - 1, 0) * (se.rest_seconds or 0)
        else:
            total += se.duration_seconds or 0
        if i < len(items) - 1:
            total += se.rest_after_seconds or 0
    return total


def _categories(set_exercises) -> List[str]:
    """Distinct exercise categories in set order."""
    seen: List[str] = []
    for se in sorted(set_exercises, key=lambda se: se.order):
        c = se.exercise.category.value if se.exercise else None
        if c and c not in seen:
            seen.append(c)
    return seen


@router.get("/", response_model=List[SetSummary])
def list_sets(db: Session = Depends(get_db)):
    """List all workout sets with summary info."""
    sets = db.query(Set).order_by(Set.name).all()

    # Add exercise count to each set
    result = []
    for workout_set in sets:
        set_dict = {
            "id": workout_set.id,
            "name": workout_set.name,
            "description": workout_set.description,
            "created_at": workout_set.created_at,
            "updated_at": workout_set.updated_at,
            "exercise_count": len(workout_set.set_exercises),
            "est_seconds": estimate_seconds(workout_set.set_exercises),
            "times_done": len(workout_set.workout_log_sets),
            "categories": _categories(workout_set.set_exercises),
        }
        result.append(set_dict)

    return result


@router.get("/{set_id}", response_model=SetSchema)
def get_set(set_id: str, db: Session = Depends(get_db)):
    """Get a specific set with full exercise details."""
    workout_set = db.query(Set).filter(Set.id == set_id).first()

    if not workout_set:
        raise HTTPException(status_code=404, detail="Set not found")

    # Build response with exercises
    exercises_data = []
    for set_ex in workout_set.set_exercises:
        exercises_data.append({
            "id": set_ex.id,
            "exercise_id": set_ex.exercise_id,
            "order": set_ex.order,
            "type": set_ex.type,
            "reps": set_ex.reps,
            "sets": set_ex.sets,
            "duration_seconds": set_ex.duration_seconds,
            "rest_seconds": set_ex.rest_seconds,
            "rest_after_seconds": set_ex.rest_after_seconds,
            "notes": set_ex.notes,
            "exercise": set_ex.exercise
        })

    return {
        "id": workout_set.id,
        "name": workout_set.name,
        "description": workout_set.description,
        "created_at": workout_set.created_at,
        "updated_at": workout_set.updated_at,
        "exercises": exercises_data
    }


@router.post("/", response_model=SetSchema, status_code=201)
def create_set(set_data: SetCreate, db: Session = Depends(get_db)):
    """Create a new workout set."""
    # Check if set with same name exists
    existing = db.query(Set).filter(Set.name == set_data.name).first()
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"Set with name '{set_data.name}' already exists"
        )

    # Validate all exercises exist
    exercise_ids = [ex.exercise_id for ex in set_data.exercises]
    if exercise_ids:
        exercises = db.query(Exercise).filter(Exercise.id.in_(exercise_ids)).all()
        if len(exercises) != len(set(exercise_ids)):
            raise HTTPException(
                status_code=404,
                detail="One or more exercises not found"
            )

    # Create set
    workout_set = Set(
        name=set_data.name,
        description=set_data.description
    )
    db.add(workout_set)
    db.flush()  # Get the ID without committing

    # Add exercises to set
    for ex_data in set_data.exercises:
        set_exercise = SetExercise(
            set_id=workout_set.id,
            **ex_data.model_dump()
        )
        db.add(set_exercise)

    db.commit()
    db.refresh(workout_set)

    return get_set(workout_set.id, db)


@router.put("/{set_id}", response_model=SetSchema)
def update_set(
    set_id: str,
    set_data: SetUpdate,
    db: Session = Depends(get_db)
):
    """Update an existing workout set."""
    workout_set = db.query(Set).filter(Set.id == set_id).first()

    if not workout_set:
        raise HTTPException(status_code=404, detail="Set not found")

    # Check if new name conflicts
    if set_data.name and set_data.name != workout_set.name:
        existing = db.query(Set).filter(Set.name == set_data.name).first()
        if existing:
            raise HTTPException(
                status_code=409,
                detail=f"Set with name '{set_data.name}' already exists"
            )

    # Update basic fields
    if set_data.name is not None:
        workout_set.name = set_data.name
    if set_data.description is not None:
        workout_set.description = set_data.description

    # Update exercises if provided
    if set_data.exercises is not None:
        # Validate all exercises exist
        exercise_ids = [ex.exercise_id for ex in set_data.exercises]
        if exercise_ids:
            exercises = db.query(Exercise).filter(Exercise.id.in_(exercise_ids)).all()
            if len(exercises) != len(set(exercise_ids)):
                raise HTTPException(
                    status_code=404,
                    detail="One or more exercises not found"
                )

        # Delete existing exercises
        db.query(SetExercise).filter(SetExercise.set_id == set_id).delete()

        # Add new exercises
        for ex_data in set_data.exercises:
            set_exercise = SetExercise(
                set_id=set_id,
                **ex_data.model_dump()
            )
            db.add(set_exercise)

    db.commit()
    db.refresh(workout_set)

    return get_set(set_id, db)


@router.delete("/{set_id}", status_code=204)
def delete_set(set_id: str, db: Session = Depends(get_db)):
    """Delete a workout set."""
    workout_set = db.query(Set).filter(Set.id == set_id).first()

    if not workout_set:
        raise HTTPException(status_code=404, detail="Set not found")

    db.delete(workout_set)
    db.commit()

    return None
