# SetCard

One routine in the Sets list or in “most used” on the dashboard.

## Anatomy
Name (`heading`), meta line (exercise count · estimated duration · times done), category chips for the categories it contains (3 at most, then “+n”), and actions: **Start** (primary, small) and an `edit` IconButton.

## Rules
- Estimated duration = the sum of work time, rest between sets and rest before the next exercise, with reps counted at about 3s each. Show it rounded: “≈ 24 min”.
- The whole card opens the editor; Start goes straight to the session.

## Consumer provides
`name`, `exerciseCount`, `estMinutes`, `timesDone`, `categories`, `onStart`, `onEdit`.
