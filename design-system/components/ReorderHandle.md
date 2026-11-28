# ReorderHandle

The six-dot `grip` that reorders exercise rows in the set builder. It is a 44px target at the leading edge of the row.

## States
- **Rest**: `ink-muted`. **Hover**: `ink` on `surface-muted`.
- **Grabbing**: the handle turns `primary-soft`, the row lifts with `shadow-3` and scales to 1.02, and a `primary-soft` drop line marks where it will land.
- Keyboard: focus the handle, press Space to pick up, use the arrows to move and Space to drop. Announce “Moved to position 3 of 5”.
- Drag only from the handle, never the whole row, so scrolling still works on touch.

## Consumer provides
`onMove(from, to)` and the row's accessible name.
