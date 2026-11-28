# ProgressBar

Linear progress for the whole session (“Exercise 2/5”) and, segmented, for the sets inside an exercise (“Set 1/3”).

## Use
- Continuous: an 8px `timer-track` bar with a `primary` fill (`rest` during a rest), and a label row above with tabular numbers.
- Segmented: one 6px segment per set; done sets are `primary`, the current one is `primary` at 45%.
- `role="progressbar"` with `aria-valuenow`, `aria-valuemax` and a text label. The width animates over `dur-base`.

## Consumer provides
`value`, `max`, `label`, and `segmented`.
