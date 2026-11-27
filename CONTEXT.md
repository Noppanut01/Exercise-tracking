# Workout Set Builder & Logger

A simple workout tracking application that allows users to:
1. Create custom exercise libraries
2. Build workout sets/routines from exercises
3. Log daily workouts
4. Track workout history

## Project Vision

**Problem:** Most workout apps are too complex or require specific equipment. Users want a simple way to create their own workout routines and track when they complete them.

**Solution:** A lightweight web app where users can:
- Define exercises (push-ups, running, planks, etc.)
- Combine exercises into sets/routines with reps or time
- Log which sets they completed each day
- View workout history and stats

## Core Features (MVP)

### 1. Exercise Library
- Create custom exercises
- Categorize by type (Strength, Cardio, Flexibility, etc.)
- Each exercise has: name, category, description

### 2. Set/Routine Builder
- Create workout sets with multiple exercises
- For each exercise in a set, specify:
  - Type: Reps-based OR Time-based
  - If reps: number of reps, number of sets, rest time
  - If time: duration in seconds
  - Optional notes

### 3. Daily Workout Logger
- Select date
- Mark which sets were completed that day
- Option to mark as rest day
- Add notes per workout session

### 4. Built-in Timer
- Countdown timer for time-based exercises
- Rest timer between sets
- Visual and audio alerts

### 5. History & Stats
- Calendar view of workout days
- Workout streak counter
- Most frequent sets
- Monthly workout count

## User Flow Example

```
1. User creates exercises:
   - Push-ups (Strength)
   - Plank (Core)
   - Running (Cardio)

2. User creates "Morning Routine" set:
   - Push-ups: 20 reps × 3 sets (60s rest)
   - Plank: 60 seconds
   - Running: 20 minutes

3. User logs workout:
   - Date: 2025-01-15
   - Completed: "Morning Routine" ✅
   - Notes: "Felt strong today!"

4. User views history:
   - Calendar shows workout days
   - 7-day streak 🔥
   - 15 workouts this month
```

## Tech Stack Decisions

### Frontend
- **Framework:** Next.js 15
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Why:** 
  - App Router for better structure
  - Type safety with TypeScript
  - Fast development with Tailwind

### Backend
- **Framework:** FastAPI (Python 3.11+)
- **Why:**
  - Fast to build REST APIs
  - Auto-generated API docs
  - Python for future ML features (recommendations, analytics)

### Database
- **Storage:** SQLite
- **Why:**
  - Simple file-based database
  - No server setup needed
  - Easy to query and backup
  - Perfect for single-user or small team usage

### Deployment
- **Platform:** Railway
- **Why:**
  - Easy monorepo deployment
  - $5/month free tier sufficient for MVP
  - Auto-deploy from git branch
  - Built-in volume storage for SQLite

## Data Model

### Exercise
```
- id (UUID)
- name (string)
- category (enum: strength, cardio, flexibility, sports, other)
- description (text, optional)
- created_at (timestamp)
```

### Set/Routine
```
- id (UUID)
- name (string)
- description (text, optional)
- created_at (timestamp)
- updated_at (timestamp)
```

### SetExercise (many-to-many)
```
- id (UUID)
- set_id (FK to Set)
- exercise_id (FK to Exercise)
- order (integer)
- type (enum: reps, time)
- reps (integer, nullable)
- sets (integer, nullable)
- duration_seconds (integer, nullable)
- rest_seconds (integer, nullable)
- notes (text, optional)
```

### WorkoutLog
```
- id (UUID)
- date (date)
- is_rest_day (boolean)
- rest_day_note (text, optional)
- created_at (timestamp)
```

### WorkoutLogSet (many-to-many)
```
- id (UUID)
- log_id (FK to WorkoutLog)
- set_id (FK to Set)
- completed_at (timestamp)
- notes (text, optional)
```

## Project Structure

```
workout-logger/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py           # FastAPI app
│   │   ├── database.py       # SQLite connection
│   │   ├── models.py         # SQLAlchemy models
│   │   ├── schemas.py        # Pydantic schemas
│   │   └── routers/
│   │       ├── exercises.py
│   │       ├── sets.py
│   │       └── logs.py
│   ├── requirements.txt
│   └── README.md
│
├── frontend/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx          # Dashboard/Today
│   │   ├── exercises/        # Exercise library
│   │   ├── sets/             # Set builder
│   │   ├── history/          # Calendar & logs
│   │   └── globals.css
│   ├── components/
│   │   ├── Timer.tsx
│   │   ├── Calendar.tsx
│   │   ├── SetCard.tsx
│   │   └── ExerciseCard.tsx
│   ├── lib/
│   │   └── api.ts            # API client
│   ├── types/
│   │   └── index.ts
│   ├── package.json
│   └── README.md
│
├── data/
│   └── workout.db            # SQLite database
│
└── README.md
```

## Development Phases

### Phase 1: Backend Foundation ✅ (Target: Day 1)
- [x] SQLite schema
- [x] SQLAlchemy models
- [x] Pydantic schemas
- [x] CRUD operations for exercises
- [x] CRUD operations for sets
- [x] CRUD operations for logs

### Phase 2: Frontend Core ✅ (Target: Day 2-3)
- [ ] Exercise management UI
- [ ] Set builder UI
- [ ] Daily logger UI
- [ ] API integration

### Phase 3: Timer & Polish ✅ (Target: Day 4)
- [ ] Timer component
- [ ] Rest timer
- [ ] Audio/visual alerts
- [ ] UI polish

### Phase 4: History & Stats ✅ (Target: Day 5)
- [ ] Calendar view
- [ ] Streak calculation
- [ ] Stats dashboard

### Phase 5: Deployment ✅ (Target: Day 6)
- [ ] Railway configuration
- [ ] Environment setup
- [ ] Testing in production

## Future Ideas (Post-MVP)

- Exercise GIFs/images
- Pre-built routine templates
- Share sets with friends
- Export workout history (CSV/PDF)
- Progressive overload tracking
- Body metrics tracking (weight, measurements)
- Mobile app (React Native)
- Multi-user support with accounts

## Notes

- Keep it simple - no authentication for MVP (single user)
- Focus on core workout logging functionality
- Timer is essential for usability
- Calendar view for motivation (streak visualization)
- SQLite makes deployment simple (no external DB needed)
