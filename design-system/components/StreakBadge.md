# StreakBadge

The flame and the current streak count, in the app bar or on a card.

## States
- **Lit** (today is logged, as a workout or a planned rest day): a filled flame in `streak` on `warning-soft`.
- **Pending** (today isn't logged yet and the day isn't over): an outline flame with a dashed `warning` border. The streak is not broken, so say “Log today to keep it”, never “You'll lose it”.
- **Zero** (no current streak): `ink-muted` on `surface-muted`. Copy is a fresh start: “Start a streak today”.
- **Bump**: when a workout adds +1, scale to 1.18 and back over `dur-celebrate` with `ease-spring`, once. A rest day keeps the count with no bump.

## Consumer provides
`count`, `state` (`lit` | `pending` | `zero`) and an `aria-label` such as “Current streak 12 days, today logged”.
