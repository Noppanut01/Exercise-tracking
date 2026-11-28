# SegmentedControl

Two or three mutually exclusive options side by side. Its main job is the **Reps / Time** toggle on each exercise row of the set builder, which swaps the inputs below it (Reps and Sets steppers, or a Duration stepper).

## Use
- The selected segment is a `primary` fill with `on-primary` text and `shadow-1`; the others are `ink-muted` on the `surface-muted` track.
- Each segment is at least 40px tall inside a 48px track, and 88px wide. Pair the word with an icon (`check` or `timer`) so the choice doesn't rely on colour.
- Use `role="radiogroup"` with `role="radio"` and `aria-checked`. Switching is instant, crossfading over `dur-fast`.

## Consumer provides
`options` (label and icon), `value`, `onChange`.
