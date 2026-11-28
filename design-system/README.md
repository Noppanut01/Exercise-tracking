Workout Logger is a personal, mobile-first tool for building your own exercise sets, running them with a timer, and keeping a daily streak that respects planned rest days. It is used mid-workout, sweaty, at arm's length. Everything here serves that moment: big targets, high contrast, numbers you can read at a glance, and a calm voice that never shames.

## Content fundamentals

- **Voice: simple, calm, encouraging.** Short sentences. No exclamation marks, no hype, no guilt. Speak to the user as “you”; the app never says “we” or “I”.
- **A rest day is a good choice, not a lesser one.** “Rest day, streak kept.” Never “You skipped” or “You missed”.
- **A broken streak is a fresh start.** “Start a streak today.” Never “You lost your 21-day streak”. A missed day in History is shown plainly, never in `danger`.
- **An unlogged today is pending, not lost.** “Your streak is safe until midnight.” Never a countdown to failure.
- **Buttons are verbs, sentence case:** “Log workout”, “Start next set”, “Skip rest”, “Keep going”. In Thai, short and polite without particles: “บันทึกการออกกำลังกาย”, “เริ่มเซ็ตถัดไป”, “ข้ามการพัก”.
- **Bilingual by design.** Every string must fit in both Thai and English. Thai runs about 10 to 30% longer, so give labels room and never truncate a button.
- **Numbers carry units:** “20 reps × 3”, “60s”, “≈ 24 min”, “12 days”. Use `×` for sets and `≈` for estimates.
- **No emoji** in UI copy. The flame is an icon (`streak`), not 🔥.
- **No social features:** no feeds, leaderboards, comparisons, badges for others or shareable brag cards.

## Visual foundations

### Colour

- Two themes: `light` (default) and `dark`. Build with the semantic tokens; the `gray-*`, `teal-*`, `dusk-*`, `amber-*`, `ember-*` and `red-*` scales exist only to feed them.
- **Grounds:** `surface` (page), `surface-raised` (cards, sheets, tab bar), `surface-field` (inputs), `surface-muted` (tracks, skeletons, disabled fills). Text is `ink`, `ink-muted` or `ink-subtle`.
- **Brand = done.** `primary` (teal) is the primary action, the workout-done day, the work timer and the selected segment. Text on it is always `on-primary`, never a literal white: dark theme flips it to dark ink.
- **Each state has its own colour, and each colour means one thing:**
  - workout done: `primary` / `success` on `primary-soft`
  - planned rest: `rest` on `rest-soft` (calm dusk blue)
  - streak and flame: `streak` (amber) on `warning-soft`
  - streak at risk / pending today: `warning` with a dashed border, on `warning-soft`
  - destructive and errors: `danger` / `danger-soft`. Never used for a missed day or a broken streak.
  - last 10 seconds of a countdown: `timer-urgent` (ember). Only on the timer.
- **Timer states:** `timer-work`, `timer-rest`, `timer-urgent` on `timer-track`.
- **Categories:** `cat-strength`, `cat-cardio`, `cat-flexibility`, `cat-sports`, `cat-other`, each as text or icon on its `-soft` pair. Category colour means category only, and always comes with the word or the icon.
- **Contrast.** Every text token passes 4.5:1 on the grounds its note names, in both themes. Control borders (`border-strong`), the `focus-ring` and meaningful icons pass 3:1. `border` is decorative only.
- **States differ in shape, not only hue.** Workout = solid disc, rest = soft disc with a dashed ring, missed = empty, today = ring. `danger` and `success` sit at similar lightness, so they always carry an icon or a word.

### Typography

- One family: **IBM Plex Sans Thai** (`--font-sans`), which covers Thai and Latin. The `fonts/` files are split into a Thai and a Latin subset by `unicode-range` at 400, 500, 600 and 700. Fallback: Noto Sans Thai, then the system UI font.
- Its digits are **tabular by default**, so timers, reps and stats never jitter. Keep `font-variant-numeric: tabular-nums` on any number that changes.
- Scale: `num-timer` 96/96 for countdowns and the reps target, `num-hero` 48/52 for the streak, `num-stat` 28/32, then `title-lg` 28/40, `title` 22/32, `heading` 18/28, `body` 16/26, `body-strong`, `small` 14/22, `label` 14/20, `caption` 12/18, `button` 16/24, `button-xl` 20/28.
- **Thai needs height.** Body line height is 1.625. Don't tighten line height below the token, and don't use all-caps for anything that might be Thai. Uppercase eyebrows are for English-only labels.
- Text never goes below 12px; session text is never below 14px.

### Spacing and layout

- A 4px base: `space-1` (4) … `space-16` (64). Phone screens have a `space-4` side margin; cards pad `space-4`, and the Today card and sheets pad `space-5`.
- Mobile-first, a single column at 360 to 430px. From 768px: top nav, content max 720px for lists, and a 2-column grid for stat tiles and exercise cards.
- Stack sections with `space-4`; a section title is `label` in `ink-muted`, with an optional text link on the right.

### Touch targets

- `tap-min` 44px is the floor for every control, chips and drag handles included.
- `tap-comfy` 48px for buttons, inputs and steppers.
- `tap-session` 64px for every control in a workout session and the Today card buttons; `tap-session-xl` 88px for the one SessionButton per session state.
- Keep 8px (`space-2`) at minimum between adjacent targets.

### Shape, borders, elevation

- Friendly and rounded: `radius-md` (12) for controls, `radius-lg` (16) for cards, `radius-xl` (24) for the session button, dialogs and sheets, and `radius-full` for chips, discs and icon buttons.
- Borders: `line-hairline` 1px for card edges and controls, `line-strong` 2px for error and calendar rings, `line-focus` 3px for focus.
- Elevation is quiet: `shadow-1` for resting cards, `shadow-2` for hover and toasts, `shadow-3` for sheets, dialogs and a dragged row. Separate with hairlines first and shadows second.

### Focus

Keyboard focus is a solid 3px `focus-ring` outline with a 2px offset (0 offset on inputs, where the border also turns `focus-ring`). It passes 3:1 on every surface in both themes. Never remove it without a replacement.

### Motion

Timings are tokens: `dur-instant` 100ms for press, `dur-fast` 160ms for hover and colour, `dur-base` 240ms for state changes, `dur-slow` 400ms for sheets, `dur-celebrate` 900ms, and `dur-tick` 1000ms. Curves: `ease-standard`, `ease-enter`, `ease-exit`, and `ease-spring` (celebrations only).

- **Timer tick:** the ring arc advances once per second, linear over `dur-tick`. Digits change in place and never slide.
- **State change** (work → rest → next): the ring colour crossfades over `dur-base`, the mode label swaps, and the progress bar grows. A short beep and, where available, a vibration fire at each automatic change. They always come with a visible change, never alone.
- **Urgent** (last 10s): digits and ring turn `timer-urgent` and the digits pulse to scale 1.06 once a second.
- **Completion:** the check disc bumps (scale up and settle) once with `ease-spring` over `dur-celebrate`. No confetti.
- **Streak +1:** the StreakBadge bumps once. A rest day keeps the number with no bump.
- **Reduced motion** (`prefers-reduced-motion: reduce`): no pulse, bump, shimmer or slide. State is carried by colour, label and an instant change.

## Iconography

- One set, in the **Icons** asset group: 24px grid, 2px stroke, round caps and joins, no fills, drawn in `currentColor`. Inline the SVG so it takes the text colour; as an `<img>` it renders black. These are original glyphs drawn for this system.
- **Categories:** `strength` (dumbbell), `cardio` (heart and pulse), `flexibility` (stretching figure), `sports` (ball), `other` (grid). **Session:** `timer`, `play`, `pause`, `skip`, `check`, `close`. **Days:** `rest` (moon), `streak` (flame, filled when lit), `calendar`. **Edit:** `edit`, `delete`, `plus`, `minus`, `grip`, `more`, `note`. **Nav:** `home`, `sets`, `chevron-left`, `chevron-right`, `chevron-down`. **Feedback:** `alert`, `retry`.
- Sizes: 16 in chips and meta lines, 20 in buttons and rows, 22 to 24 in the tab bar and app bar, 28 to 32 in the session.
- An icon-only control always has an `aria-label`. Decorative icons are `aria-hidden`.
- **No logo yet.** Set the name “Workout Logger” in `heading`/700 type beside the `streak` icon until a mark exists.

## Accessibility notes

- Contrast is checked for both themes (see Colour). Re-check any new pair against the token notes.
- Every state carries a non-colour cue: icon, word, fill style or border style.
- Countdown: `role="timer"` with polite announcements at 10s and at 0 rather than every second. Progress uses `role="progressbar"`.
- Steppers are `role="spinbutton"` and the segmented control is a `radiogroup`. Reordering works by keyboard (Space, then arrows) and is announced.
- Sheets and dialogs trap focus, close on Escape and return focus to the opener. Confirm dialogs focus the safe choice.
- Respect `prefers-reduced-motion` and `prefers-color-scheme` (default to the system theme, with an in-app override).
- Support text zoom to 200% without clipping. Session layouts stack vertically and never fix text heights.

## Using this system

- Tokens compile to CSS custom properties (`--primary`, `--space-4`, `--font-sans`…) with a `[data-theme="dark"]` override. Set `data-theme` on `<html>`.
- `components/bundle.css` holds the reference styles for every component (`wl-` classes), written only against those variables. The previews are static HTML renditions; port the class recipes into your React components.
- For Tailwind, see the **Tailwind theme** section: the theme maps utilities onto the same variables, so `bg-primary text-on-primary rounded-md h-tap-comfy` stays themeable.
