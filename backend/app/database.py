"""Database configuration and session management."""

import os
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# Database URL - SQLite file
DATABASE_DIR = os.getenv("DATABASE_DIR", "../data")
os.makedirs(DATABASE_DIR, exist_ok=True)
DATABASE_URL = f"sqlite:///{DATABASE_DIR}/workout.db"

# Create engine
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}  # Needed for SQLite
)

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for models
Base = declarative_base()


def get_db():
    """Dependency to get database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Initialize database - create all tables."""
    from app.models import Activity, Exercise, Set, SetExercise, WorkoutLog, WorkoutLogSet  # noqa: F401 (registers tables)
    Base.metadata.create_all(bind=engine)
    _migrate()


def _migrate():
    """Tiny additive migrations for existing SQLite files (create_all never alters tables)."""
    cols = {c["name"] for c in inspect(engine).get_columns("set_exercises")}
    ex_cols = {c["name"] for c in inspect(engine).get_columns("exercises")}
    with engine.begin() as conn:
        if "rest_after_seconds" not in cols:
            conn.execute(text("ALTER TABLE set_exercises ADD COLUMN rest_after_seconds INTEGER DEFAULT 60"))
        if "image_files" not in ex_cols:
            conn.execute(text("ALTER TABLE exercises ADD COLUMN image_files TEXT"))
        if "image_source" not in ex_cols:
            conn.execute(text("ALTER TABLE exercises ADD COLUMN image_source VARCHAR(200)"))
