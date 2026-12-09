"""FastAPI main application."""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.routers import exercises, sets, logs, backup, media

# Initialize database
init_db()

# Create FastAPI app
app = FastAPI(
    title="Workout Logger API",
    description="Build workout sets and track daily workouts with built-in timer support",
    version="2.0.0"
)

# CORS: only needed when the browser calls the API directly (local dev).
# In production the frontend proxies /api/* to this service over a private
# network, so the browser never talks to it.
allowed_origins = ["http://localhost:3000", "http://localhost:3001"]
if os.getenv("FRONTEND_URL"):
    allowed_origins.append(os.getenv("FRONTEND_URL"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(exercises.router)
app.include_router(sets.router)
app.include_router(logs.router)
app.include_router(backup.router)
app.include_router(media.router)


@app.get("/")
def root():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "Workout Logger API",
        "version": "2.0.0",
        "features": [
            "Exercise library with categories",
            "Custom workout set builder",
            "Daily workout logging",
            "Rest day tracking",
            "Workout streaks",
            "Timer support (rest between exercises/sets)"
        ]
    }


@app.get("/health")
def health_check():
    """Detailed health check."""
    return {
        "status": "ok",
        "database": "connected"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", 8000)),
        reload=True
    )
