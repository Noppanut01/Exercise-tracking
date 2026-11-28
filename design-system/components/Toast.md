# Toast

A brief confirmation above the tab bar: “Set logged”, “Rest day saved”, “Exercise deleted · Undo”. Inverse colours (`ink` ground, `surface-raised` text), `radius-md`, `shadow-2`.

## Use
- One line, past tense, no exclamation marks. It stays 4s, or 6s with an action. One toast at a time.
- An undo action replaces a confirm dialog only for cheap, reversible actions.
- `role="status"`; errors that need a decision use ErrorBanner instead.

## Consumer provides
`message`, an optional `action` (label and handler), `duration`.
