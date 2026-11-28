# NumberStepper

Minus and plus buttons around a tabular number, for reps, sets, duration and rest seconds.

## Use
- Default buttons are 48px; the `lg` stepper (64px buttons, `num-stat` value) is for the finish screen and anywhere mid-workout.
- A step of 1 for reps and sets, and 5 or 15 for seconds (match the field). Long-press repeats.
- Show the unit small after the value (`s`, `×`, `reps`). Disable the minus button at the minimum instead of letting it go to zero.
- The value is a `role="spinbutton"` with `aria-valuenow`, min and max. Arrow keys step it.

## Consumer provides
`label`, `value`, `min`, `max`, `step`, `unit`.
