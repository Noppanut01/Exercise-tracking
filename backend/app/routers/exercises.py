"""Exercise API endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload
from typing import List

from app.database import get_db
from app.media import delete_files
from app.models import Exercise, ExerciseCategory
from app.schemas import Exercise as ExerciseSchema, ExerciseCreate, ExerciseUpdate

router = APIRouter(prefix="/exercises", tags=["exercises"])


@router.get("/", response_model=List[ExerciseSchema])
def list_exercises(
    category: ExerciseCategory | None = None,
    db: Session = Depends(get_db)
):
    """List all exercises, optionally filtered by category."""
    query = db.query(Exercise).options(selectinload(Exercise.set_exercises))

    if category:
        query = query.filter(Exercise.category == category)

    exercises = query.order_by(Exercise.name).all()
    return exercises


@router.get("/{exercise_id}", response_model=ExerciseSchema)
def get_exercise(exercise_id: str, db: Session = Depends(get_db)):
    """Get a specific exercise by ID."""
    exercise = db.query(Exercise).filter(Exercise.id == exercise_id).first()

    if not exercise:
        raise HTTPException(status_code=404, detail="Exercise not found")

    return exercise


@router.post("/", response_model=ExerciseSchema, status_code=201)
def create_exercise(exercise_data: ExerciseCreate, db: Session = Depends(get_db)):
    """Create a new exercise."""
    # Check if exercise with same name already exists
    existing = db.query(Exercise).filter(Exercise.name == exercise_data.name).first()
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"Exercise with name '{exercise_data.name}' already exists"
        )

    # Create new exercise
    exercise = Exercise(**exercise_data.model_dump())
    db.add(exercise)
    db.commit()
    db.refresh(exercise)

    return exercise


@router.put("/{exercise_id}", response_model=ExerciseSchema)
def update_exercise(
    exercise_id: str,
    exercise_data: ExerciseUpdate,
    db: Session = Depends(get_db)
):
    """Update an existing exercise."""
    exercise = db.query(Exercise).filter(Exercise.id == exercise_id).first()

    if not exercise:
        raise HTTPException(status_code=404, detail="Exercise not found")

    # Check if new name conflicts with another exercise
    if exercise_data.name and exercise_data.name != exercise.name:
        existing = db.query(Exercise).filter(Exercise.name == exercise_data.name).first()
        if existing:
            raise HTTPException(
                status_code=409,
                detail=f"Exercise with name '{exercise_data.name}' already exists"
            )

    # Update fields
    update_data = exercise_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(exercise, field, value)

    db.commit()
    db.refresh(exercise)

    return exercise


@router.delete("/{exercise_id}", status_code=204)
def delete_exercise(exercise_id: str, db: Session = Depends(get_db)):
    """Delete an exercise."""
    exercise = db.query(Exercise).filter(Exercise.id == exercise_id).first()

    if not exercise:
        raise HTTPException(status_code=404, detail="Exercise not found")

    files = exercise.images
    db.delete(exercise)
    db.commit()
    delete_files(files)

    return None
