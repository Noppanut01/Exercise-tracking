# Design System Prompt — Workout Set Builder & Logger

Create a complete design system for a personal workout app called **Workout Logger**. It is a mobile-first web app (Next.js + Tailwind CSS) used by a single person to build their own workout routines, run them with a built-in timer, and log every day as a workout or a planned rest day to keep a streak going.

## Product in one sentence
Build your own exercise sets, run them with a timer that knows when to keep going on its own and when to wait for you, and keep a daily streak that respects planned rest days.

## Personality and tone
- Simple, calm, encouraging. Never shaming when a streak breaks.
- Feels like a focused tool, not a social fitness app: no feeds, no leaderboards.
- Used mid-workout, sweaty, at arm's length, so primary actions must be big, high-contrast and readable at a glance.
- The UI copy is short and direct. The app should work well in both Thai and English, so typography must support Thai script.

## Core concepts (data model)
1. **Exercise**: name, category, optional description.
   Categories: Strength, Cardio, Flexibility, Sports, Other. Each needs its own color and icon.
2. **Set (routine)**: a named, ordered list of exercises. Each exercise inside a set is one of two types:
   - **Reps-based**: reps × sets (e.g. 20 reps × 3 sets) plus rest seconds between sets.
   - **Time-based**: duration in seconds (e.g. Plank 60s).
   - Each one also has rest time before the next exercise, plus optional notes.
3. **Daily log**: one per date. Either a **workout day** (one or more completed sets, each with optional notes) or a **planned rest day** (with an optional note).
4. **Stats**: current streak, longest streak, workouts this week, workouts this month, total workouts, most-used sets.

## Streak rules (must be visually clear)
- A workout day adds +1 to the streak.
- A planned, logged rest day **keeps** the streak but does not add to it.
- A day with nothing logged **breaks** the streak.
- If today hasn't been logged yet, the streak is not broken (the day isn't over yet). Show this "at risk / pending" state gently.

## Screens
1. **Dashboard / Today**
   - Today card with 3 states: not logged yet (primary CTA: "Log workout" and a secondary "Rest day" button), workout done (list of completed sets), rest day (calm style with its note).
   - Stat tiles: current streak (hero, with flame), longest streak, this week, this month, total workouts.
   - Most-used sets list, recent activity (last 5 days), quick links to Exercises, Sets and History.
2. **Exercise library**
   - List grouped or filtered by category (chips/tabs), plus add, edit and delete.
   - Empty state for first use.
3. **Set builder**
   - List of sets (name, exercise count, estimated duration).
   - Editor: name, description, ordered exercise rows you can reorder. Each row has a Reps/Time segmented toggle that changes which inputs show (reps + sets, or duration), plus rest seconds and notes.
   - Number steppers suited to touch.
4. **Workout session (the most important screen)**
   - Full-screen, focused mode with progress: "Exercise 2/5", "Set 1/3", and an overall progress bar.
   - **Time-based exercise**: a large circular countdown starts **automatically** and moves on by itself after a beep.
   - **Reps-based exercise**: a large target ("20 reps"). The user taps a giant **Done** button. After the rest, they tap **Start next set**. The app never moves on by itself.
   - **Rest state**: a visually distinct countdown that runs automatically, with a skip-rest option and a preview of what's next.
   - Last 10 seconds of any countdown: an urgent color and a subtle pulse.
   - Pause/resume, quit (with confirm), and a finish screen that logs the set to today with an optional note.
5. **History**
   - Month calendar where each day shows one of: workout (filled), rest day (distinct, softer marker), missed (empty), today, or future (disabled).
   - Streak chains should be visible across days.
   - Tap a day to see or edit its log: add or remove completed sets, toggle rest day, add notes.

## Components to define
App shell and navigation (bottom tab bar on mobile with Home, Exercises, Sets, History; top nav on desktop), buttons (primary, secondary, ghost, destructive, and an extra-large session button), icon buttons, inputs, textarea, number stepper, segmented control (Reps/Time), select, category chip/badge, cards (set card, exercise card, today card), stat tile (hero and compact), list rows with actions, reorder handle, circular timer (work, rest and urgent states), linear progress, calendar day cell (all states above), streak badge, modal/bottom sheet, confirm dialog, toast, empty states, loading skeletons, and error banner with retry.

## Foundations / tokens to deliver
- **Color**: neutral scale, primary brand color, semantic colors (success/workout done, rest day, warning/streak at risk, danger/destructive, urgent countdown), 5 category colors, timer states (work, rest, urgent). Provide light and dark themes, and keep everything at WCAG AA contrast or better.
- **Typography**: a type scale that includes an oversized numeric display for timers and reps (tabular numbers). Must support Thai script.
- **Spacing, radius, elevation/shadow, and border** scales.
- **Motion**: timer tick, state changes (work → rest → next), success/completion moment, and streak increment. Respect reduced-motion settings.
- **Iconography**: one consistent icon set covering the categories, timer, rest, streak, calendar and edit actions.
- **Touch targets**: at least 44px, and 64px or more for workout session controls.

## Deliverables
1. Token set (color, type, spacing, radius, shadow, motion) for light and dark themes, also expressed as a Tailwind theme config.
2. A component library covering all components above, with their states (default, hover, pressed, focus, disabled, loading, error).
3. Key screen mockups: Dashboard (all 3 Today states), Exercise library, Set builder editor, Workout session (time-based, reps-based, rest and finish), and History calendar with the day-detail sheet.
4. Short usage guidelines: when to use each button variant, how category colors and day states are applied, and accessibility notes.
