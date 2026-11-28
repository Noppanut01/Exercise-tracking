# CircularTimer

The big countdown ring in a workout session: 280px (`timer-ring`) with a 14px stroke, digits in `num-timer`.

## States
| State | Ring | Mode label | Behaviour |
|---|---|---|---|
| **Work** (time-based) | `timer-work` | “Work” | Starts automatically. At 0 it beeps and moves on by itself. |
| **Rest** | `timer-rest` | “Rest” + next exercise | Starts automatically. Skip rest is the SessionButton below. |
| **Urgent** (last 10 s of either) | `timer-urgent` | the same label | Digits turn `timer-urgent` and pulse once per second (scale 1.06, `dur-tick`). |
| **Paused** | `ink-subtle` | “Paused” | The digits dim to `ink-muted`; Resume replaces Pause. |

## Motion and accessibility
- The arc advances once per second with a linear `dur-tick` transition. Work to rest crossfades the ring colour over `dur-base`.
- Under reduced motion: no pulse and no arc transition; the colour change and the label carry the urgent state.
- `role="timer"`, with `aria-live="off"` while counting, plus a polite announcement at 10 s and at 0. A beep or vibration never stands alone; the screen state changes too.
- Format `m:ss` from 60s and up, plain seconds below.

## Consumer provides
`total`, `remaining`, `mode` (`work` | `rest`), `paused` and `nextLabel`.
