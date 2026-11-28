# Input

A single-line text field with its label, hint and error.

## Use
- Always a visible label above (`label` style). Placeholder text is an example, never the label.
- 48px tall (`tap-comfy`), `surface-field` ground, 1px `border-strong`, `radius-md`.
- Focus: a 3px `focus-ring` outline. Error: a 2px `danger` border plus a message with the `alert` icon. Colour is never the only signal.
- Use `inputmode="numeric"` for seconds and reps when a stepper is not used.

## Consumer provides
`label`, `value`, an optional `hint` and `error`, and `disabled`.
