# StatTile

A number with its label. The **hero** tile is the current streak; **compact** tiles hold the longest streak, this week, this month and total workouts.

## Use
- Hero: full width, `warning-soft` ground, a filled `streak` flame, the value in `num-hero` and one sub-line in `on-warning-soft` (for example, “Longest 21 · rest days keep it going”).
- Compact: `surface-raised` card, `caption` label above a `num-stat` value, with the unit small after it.
- Lay them out as the hero, then a 2-column grid. Numbers are tabular.
- No trend arrows and no comparisons with other people.

## Consumer provides
`label`, `value`, `unit`, an optional `sub`, and `hero`.
