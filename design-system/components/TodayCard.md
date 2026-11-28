# TodayCard

The first thing on the dashboard. It answers one question, “what about today?”, in one of three states.

## States
- **Not logged yet**: a dashed `warning` border and the eyebrow “Today · not logged yet” with the flame. The copy says the streak is safe until midnight. Two 64px buttons: **Log workout** (primary, 2/3 width) and **Rest day** (secondary, 1/3).
- **Workout done**: `primary-soft` ground. It lists the completed sets (check in `success`, set name, duration), with an option to add another.
- **Rest day**: `rest-soft` ground, the `rest` moon, “Planned rest day: your streak is kept”, and the note if there is one.

## Tone
Calm and kind. Never “You missed”, “Don't break your streak!” or exclamation marks. A rest day is a good choice, not a lesser one.

## Consumer provides
`state`, `completedSets` (name, duration, note), `restNote`, `streak`, and the two handlers.
