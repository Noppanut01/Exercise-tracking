"""FastAPI main application."""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.routers import exercises, sets, logs

# Initialize database
init_db()

# Create FastAPI app
app = FastAPI(
    title="Workout Logger API",
    description="Build workout sets and track daily workouts with built-in timer support",
    version="2.0.0"
)

# CORS middleware
allowed_origins = [
    "http://localhost:3000",
    "http://localhost:3001",
]

# Add Railway frontend domain if set
railway_frontend = os.getenv("FRONTEND_URL")
if railway_frontend:
    allowed_origins.append(railway_frontend)

# Allow all Railway domains in production
if os.getenv("RAILWAY_ENVIRONMENT"):
    allowed_origins.append("https://*.up.railway.app")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"https://.*\.up\.railway\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(exercises.router)
app.include_router(sets.router)
app.include_router(logs.router)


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
