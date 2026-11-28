# CalendarDay

One day in the History month grid. Each state differs by **shape and fill**, not by hue alone.

## States
| State | Look | Meaning |
|---|---|---|
| **Workout** | solid `primary` disc, `on-primary` number | At least one completed set. +1 to the streak. |
| **Rest day** | `rest-soft` disc with a dashed 2px `rest` ring | Planned rest, logged. Keeps the streak, adds nothing. |
| **Missed** | no fill, `ink-muted` number | Nothing logged on a past day. The streak broke here; show it plainly, never in red. |
| **Today** | a 2px `ink` ring (on a workout day, a ring offset outside the disc) | Not over yet, so an unlogged today is never “missed”. |
| **Future** | `ink-subtle` number, not pressable | |
| **Selected** | a 3px `focus-ring` outline | The day open in the day-detail sheet. |

## Streak chain
Consecutive kept days (workout or rest) are joined by an 8px `primary` bar at 40% opacity behind the discs (`chain-l`, `chain-r`). The chain breaks at a missed day and at week edges, and continues into today while it is pending.

## Consumer provides
`date`, `state`, `chainLeft`, `chainRight`, `selected`, `onPress`. Accessible name: “Wednesday 3 November, rest day, streak day 3”.
