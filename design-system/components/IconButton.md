# IconButton

A round icon-only button. 44px (`tap-min`) everywhere; 64px (`tap-session`) inside a workout session.

## Variants
- `ghost` (default): app-bar actions, row actions (edit, more).
- `outline`: the session's Pause and Quit, beside the SessionButton.
- `primary`: the one filled action in a compact space (add an exercise row).
- `danger`: the delete action in a row. It always opens a ConfirmDialog.

## Consumer provides
An icon from the Icons group and an `aria-label`. An icon button with no label is a bug.
