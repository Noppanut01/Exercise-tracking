# Button

Standard buttons in four variants. One primary per view, for the thing the screen is for.

## Variants
| Variant | Use for | Tokens |
|---|---|---|
| `primary` | The single main action: Log workout, Save set, Start | `primary` / `on-primary`, hover `primary-hover` |
| `secondary` | The sensible alternative beside a primary: Rest day, Cancel | `surface-raised`, `ink`, 1px `border-strong` |
| `ghost` | Low-weight actions in rows, app bars and toolbars: Edit, View all | transparent, `ink`, hover `surface-muted` |
| `destructive` | Confirming a deletion or quitting a session, and only inside a ConfirmDialog | `danger` / `on-danger` |

## Sizes
- Default: `tap-comfy` (48px) tall, `space-5` side padding, `button` type style.
- `sm`: `tap-min` (44px). Never smaller; there is no "xs".
- In a workout session use **SessionButton** instead.

## States
Hover and pressed darken the fill (`primary-hover`, `danger-hover`, or `surface-muted` for secondary and ghost) and press scales to 0.97 over `dur-instant`. Focus is a 3px `focus-ring` outline with a 2px offset. Disabled is `surface-muted` with `ink-subtle` text; always say why nearby. Loading keeps the label, adds a spinner and blocks repeat taps.

## Consumer provides
A short label: verb first, sentence case (“Log workout”, “บันทึกการออกกำลังกาย”), an optional leading icon, an `onClick`, and `disabled` or `loading`.
