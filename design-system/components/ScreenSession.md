# Workout session screens

Full-screen and focused, with no tab bar. The top row holds Quit, “Exercise n/N” and “Set n/N”, then the overall ProgressBar and the set segments.

1. **Time-based** (shown in its urgent last 10s): the ring starts by itself and moves on by itself after the beep. Pause and Skip are 64px.
2. **Reps-based**: a giant target (`num-timer`) and one **Done** SessionButton. Nothing advances until it's tapped.
3. **Rest**: the `timer-rest` ring runs by itself, with a “Next” preview card and **Skip rest**.
4. **After rest (reps)**: waits for **Start next set**. The app never starts a reps set by itself.
5. **Finish**: the check mark bumps once, the streak shows +1, an optional note, then **Log to today**.

Quit always opens the ConfirmDialog.
