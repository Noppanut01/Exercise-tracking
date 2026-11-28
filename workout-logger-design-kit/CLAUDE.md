# Workout Logger — design rules for Claude Code

All UI in `frontend/` must follow the design system in `design-system/`. Read before any UI work:

1. `design-system/README.md`: brand book (voice, colour meaning, type, spacing, touch targets, motion, accessibility).
2. `design-system/components/<Name>.md`: guidelines for the component you are building.
3. `design-system/previews/<Name>.html` + `design-system/reference.css`: the reference rendering. Match it, but build with Tailwind utilities, not `wl-*` classes.

## Rules
- Use tokens only, via Tailwind classes from `tailwind.config.ts` (`bg-primary`, `text-on-primary`, `rounded-lg`, `h-tap-comfy`, `text-num-timer`). Never hard-code hex, px, or Tailwind default palette colours (`gray-500`, `blue-600`).
- Theme switches with `data-theme` on `<html>`; never use `dark:` variants.
- Touch targets: ≥ `tap-min` (44px) everywhere, ≥ `tap-session` (64px) in the workout session, one `tap-session-xl` SessionButton per session state.
- Icons: inline SVGs from `design-system/icons/` (currentColor). No emoji, no other icon library.
- Text must work in Thai and English: keep token line heights, no `uppercase` on text that may be Thai.
- Copy is calm and never shaming (see README › Content fundamentals).
- Respect `prefers-reduced-motion`.
- New components go in `frontend/components/ui/`, one per file, typed props, matching the component's `.md`.
- If a design decision is not covered by the system, ask instead of inventing a value.
