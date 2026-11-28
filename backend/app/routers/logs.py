"""Workout logs API endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from typing import List
from datetime import date, datetime, timedelta

from app.clock import today as app_today
from app.database import get_db
from app.models import Activity, Exercise, WorkoutLog, WorkoutLogSet, Set
from app.schemas import (
    ActivityCreate,
    WorkoutLog as WorkoutLogSchema,
    WorkoutLogCreate,
    WorkoutLogUpdate,
    WorkoutStats
)

router = APIRouter(prefix="/logs", tags=["logs"])


def is_workout_day(log: WorkoutLog) -> bool:
    """A completed set or a hand-logged activity makes a workout day (owner, 2026-11-29)."""
    return not log.is_rest_day and (len(log.workout_log_sets) > 0 or len(log.activities) > 0)


def serialize_log(log: WorkoutLog) -> dict:
    return {
        "id": log.id,
        "date": log.date,
        "is_rest_day": log.is_rest_day,
        "rest_day_note": log.rest_day_note,
        "created_at": log.created_at,
        "completed_sets": [
            {
                "id": ls.id,
                "set_id": ls.set_id,
                "set_name": ls.set.name,
                "completed_at": ls.completed_at,
                "notes": ls.notes,
            }
            for ls in log.workout_log_sets
        ],
        "activities": list(log.activities),
    }


def calculate_streaks(logs: List[WorkoutLog], today: date) -> tuple[int, int]:
    """Lenient streaks: workout days add 1, logged rest days keep the streak
    without adding, and any day with no log (or an empty log) breaks it."""
    by_date = {log.date: log for log in logs if log.date <= today}
    if not by_date:
        return 0, 0

    longest = 0
    running = 0
    day = min(by_date)
    while day <= today:
        log = by_date.get(day)
        if log is None or (not log.is_rest_day and not is_workout_day(log)):
            # Today isn't over yet, so an unlogged today doesn't break the streak
            if day != today:
                running = 0
        elif is_workout_day(log):
            running += 1
            longest = max(longest, running)
        day += timedelta(days=1)

    return running, longest


@router.get("/", response_model=List[WorkoutLogSchema])
def list_logs(
    start_date: date | None = None,
    end_date: date | None = None,
    limit: int = 30,
    db: Session = Depends(get_db)
):
    """List workout logs, optionally filtered by date range."""
    query = db.query(WorkoutLog)

    if start_date:
        query = query.filter(WorkoutLog.date >= start_date)
    if end_date:
        query = query.filter(WorkoutLog.date <= end_date)

    logs = query.order_by(WorkoutLog.date.desc()).limit(limit).all()

    return [serialize_log(log) for log in logs]


@router.get("/{log_date}", response_model=WorkoutLogSchema)
def get_log(log_date: date, db: Session = Depends(get_db)):
    """Get workout log for a specific date."""
    log = db.query(WorkoutLog).filter(WorkoutLog.date == log_date).first()

    if not log:
        raise HTTPException(status_code=404, detail="No log found for this date")

    return serialize_log(log)


@router.post("/", response_model=WorkoutLogSchema, status_code=201)
def create_log(log_data: WorkoutLogCreate, db: Session = Depends(get_db)):
    """Create a new workout log."""
    # Check if log for this date already exists
    existing = db.query(WorkoutLog).filter(WorkoutLog.date == log_data.date).first()
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"Log for {log_data.date} already exists. Use PUT to update."
        )

    # Validate all sets exist
    if log_data.completed_sets:
        set_ids = [cs.set_id for cs in log_data.completed_sets]
        sets = db.query(Set).filter(Set.id.in_(set_ids)).all()
        if len(sets) != len(set(set_ids)):
            raise HTTPException(
                status_code=404,
                detail="One or more sets not found"
            )

    # Create log
    log = WorkoutLog(
        date=log_data.date,
        is_rest_day=log_data.is_rest_day,
        rest_day_note=log_data.rest_day_note
    )
    db.add(log)
    db.flush()

    # Add completed sets
    for cs_data in log_data.completed_sets:
        log_set = WorkoutLogSet(
            log_id=log.id,
            set_id=cs_data.set_id,
            notes=cs_data.notes
        )
        db.add(log_set)

    db.commit()
    db.refresh(log)

    return get_log(log.date, db)


@router.put("/{log_date}", response_model=WorkoutLogSchema)
def update_log(
    log_date: date,
    log_data: WorkoutLogUpdate,
    db: Session = Depends(get_db)
):
    """Update an existing workout log."""
    log = db.query(WorkoutLog).filter(WorkoutLog.date == log_date).first()

    if not log:
        raise HTTPException(status_code=404, detail="No log found for this date")

    # Update basic fields
    if log_data.is_rest_day is not None:
        log.is_rest_day = log_data.is_rest_day
        if log.is_rest_day:
            # A planned rest day has no activities (the day sheet confirms this first).
            log.activities.clear()
    if log_data.rest_day_note is not None:
        log.rest_day_note = log_data.rest_day_note

    # Update completed sets if provided
    if log_data.completed_sets is not None:
        # Validate all sets exist
        set_ids = [cs.set_id for cs in log_data.completed_sets]
        if set_ids:
            sets = db.query(Set).filter(Set.id.in_(set_ids)).all()
            if len(sets) != len(set(set_ids)):
                raise HTTPException(
                    status_code=404,
                    detail="One or more sets not found"
                )

        # Delete existing completed sets
        db.query(WorkoutLogSet).filter(WorkoutLogSet.log_id == log.id).delete()

        # Add new completed sets
        for cs_data in log_data.completed_sets:
            log_set = WorkoutLogSet(
                log_id=log.id,
                set_id=cs_data.set_id,
                notes=cs_data.notes
            )
            db.add(log_set)

    db.commit()
    db.refresh(log)

    return get_log(log_date, db)


@router.delete("/{log_date}", status_code=204)
def delete_log(log_date: date, db: Session = Depends(get_db)):
    """Delete a workout log."""
    log = db.query(WorkoutLog).filter(WorkoutLog.date == log_date).first()

    if not log:
        raise HTTPException(status_code=404, detail="No log found for this date")

    db.delete(log)
    db.commit()

    return None


@router.get("/stats/summary", response_model=WorkoutStats)
def get_stats(db: Session = Depends(get_db)):
    """Get workout statistics."""
    all_logs = db.query(WorkoutLog).order_by(WorkoutLog.date).all()
    workout_logs = [log for log in all_logs if is_workout_day(log)]

    total_workouts = len(workout_logs)
    current_streak, longest_streak = calculate_streaks(all_logs, app_today())

    # Total exercises and sets
    total_exercises = db.query(func.count(WorkoutLogSet.id)).scalar() or 0
    total_sets = db.query(func.count(func.distinct(Set.id))).scalar() or 0

    # Most used sets
    most_used = db.query(
        Set.name,
        func.count(WorkoutLogSet.id).label('count')
    ).join(WorkoutLogSet).group_by(Set.id).order_by(func.count(WorkoutLogSet.id).desc()).limit(5).all()

    most_used_sets = [{"set_name": name, "count": count} for name, count in most_used]

    # Workouts this month
    today = app_today()
    first_of_month = date(today.year, today.month, 1)
    workouts_this_month = sum(1 for log in workout_logs if first_of_month <= log.date <= today)

    # Workouts this week
    start_of_week = today - timedelta(days=today.weekday())
    workouts_this_week = sum(1 for log in workout_logs if start_of_week <= log.date <= today)

    return {
        "total_workouts": total_workouts,
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "total_exercises": total_exercises,
        "total_sets": total_sets,
        "most_used_sets": most_used_sets,
        "workouts_this_month": workouts_this_month,
        "workouts_this_week": workouts_this_week
    }


# ==================== Activities (logged by hand) ====================

@router.post("/{log_date}/activities", response_model=WorkoutLogSchema, status_code=201)
def add_activity(log_date: date, data: ActivityCreate, db: Session = Depends(get_db)):
    """Log a run, a game, etc. Creates the day's log if needed; a rest day becomes a workout day."""
    exercise = db.query(Exercise).filter(Exercise.id == data.exercise_id).first()
    if not exercise:
        raise HTTPException(status_code=404, detail="Exercise not found")

    log = db.query(WorkoutLog).filter(WorkoutLog.date == log_date).first()
    if not log:
        log = WorkoutLog(date=log_date, is_rest_day=False)
        db.add(log)
        db.flush()
    elif log.is_rest_day:
        log.is_rest_day = False

    db.add(Activity(
        log_id=log.id,
        exercise_id=exercise.id,
        exercise_name=exercise.name,
        category=exercise.category,
        duration_seconds=data.duration_minutes * 60,
        distance_km=data.distance_km,
        notes=(data.notes or "").strip() or None,
    ))
    db.commit()
    db.refresh(log)
    return serialize_log(log)


@router.delete("/{log_date}/activities/{activity_id}", response_model=WorkoutLogSchema | None)
def remove_activity(log_date: date, activity_id: str, db: Session = Depends(get_db)):
    """Remove an activity. If the day is left with nothing, its log goes too (null is returned)."""
    log = db.query(WorkoutLog).filter(WorkoutLog.date == log_date).first()
    activity = next((a for a in (log.activities if log else []) if a.id == activity_id), None)
    if not log or not activity:
        raise HTTPException(status_code=404, detail="Activity not found")

    log.activities.remove(activity)
    if not log.is_rest_day and not log.workout_log_sets and not log.activities:
        db.delete(log)
        db.commit()
        return None
    db.commit()
    db.refresh(log)
    return serialize_log(log)
