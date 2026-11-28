# ListRow

A 64px-minimum row inside a `wl-list` card. It has an optional lead (category icon tile or ReorderHandle), a title and subtitle, and trailing actions.

## Use
- Title in `body-strong`, sub-line in `small` `ink-muted` (for example, “20 reps × 3 · rest 60s”).
- Trailing actions are 44px IconButtons: `edit` and `more`, or `delete` (danger) in edit mode. Two at most; put the rest in a sheet.
- The whole row may be pressable (it opens the item), with actions that stop propagation.
- Rows are separated by a `border` hairline, not by gaps.

## Consumer provides
`title`, `subtitle`, `lead`, `actions`, `onPress`.
