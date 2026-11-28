# Workout Logger Backend

FastAPI backend with SQLite database for workout tracking.

## Features

✅ **Exercise Library** - Create custom exercises with categories
✅ **Set Builder** - Combine exercises into workout routines  
✅ **Daily Logging** - Track workouts or rest days
✅ **Rest Timers** - Configure rest time between exercises/sets
✅ **Streak Tracking** - Current and longest workout streaks
✅ **Statistics** - Workout counts, most used sets

## Quick Start

```bash
# Install dependencies
pip install -r requirements.txt

# Run server (from the backend/ directory)
python -m uvicorn app.main:app --reload
```

API will be available at: `http://localhost:8000`
API Docs at: `http://localhost:8000/docs`

## Database

SQLite database stored at `../data/workout.db`

Auto-created on first run with tables:
- `exercises` - Exercise library
- `sets` - Workout routines
- `set_exercises` - Exercises in each set (with rest timers)
- `workout_logs` - Daily workout logs
- `workout_log_sets` - Sets completed per day

## API Endpoints

### Exercises
- `GET /exercises` - List all exercises (filter by category)
- `GET /exercises/{id}` - Get one exercise
- `POST /exercises` - Create exercise
- `PUT /exercises/{id}` - Update exercise
- `DELETE /exercises/{id}` - Delete exercise

### Sets/Routines
- `GET /sets` - List all sets
- `GET /sets/{id}` - Get set with full exercise details
- `POST /sets` - Create set
- `PUT /sets/{id}` - Update set
- `DELETE /sets/{id}` - Delete set

### Workout Logs
- `GET /logs` - List logs (filter by date range)
- `GET /logs/{date}` - Get log for specific date
- `POST /logs` - Create workout log
- `PUT /logs/{date}` - Update workout log
- `DELETE /logs/{date}` - Delete workout log
- `GET /logs/stats/summary` - Get statistics (streaks, counts)

## Environment Variables

See `.env.example` for configuration options.

## Development

```bash
# Run with auto-reload (from the backend/ directory)
python -m uvicorn app.main:app --reload

# Check database
sqlite3 ../data/workout.db
```
