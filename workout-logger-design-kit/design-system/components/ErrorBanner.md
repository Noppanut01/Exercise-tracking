# ErrorBanner

An inline message at the top of the affected region when something fails (loading history, saving a log), with a way out.

## Use
- **Error**: `danger-soft` ground, `on-danger-soft` text, the `alert` icon, a bold one-line title, one plain sentence and a **Retry** button (outlined in currentColor, 44px).
- **Warning** (`banner-warning`): `warning-soft` ground, for gentle notices such as “Today isn't logged yet”.
- Say what happened and that nothing was lost: “Couldn't save. Your log is kept on this device; try again.” Never blame the user.
- `role="alert"` for errors, `role="status"` for warnings.

## Consumer provides
`title`, `body`, `onRetry`, `tone`.
