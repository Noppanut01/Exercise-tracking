# ConfirmDialog

A blocking yes-or-no for destructive or progress-losing actions: deleting an exercise or set, removing a logged set, quitting a session.

## Use
- The title states the consequence: “Quit this workout?”. The body says what happens: “Progress in this session won't be logged.” Never blame.
- The confirm button is **destructive** and names the action (“Quit workout”, not “OK”); the cancel button is **secondary** (“Keep going”). Stack them full width; the destructive one goes on top on phones.
- Focus starts on the safe choice. Escape cancels.

## Consumer provides
`title`, `body`, `confirmLabel`, `cancelLabel`, `onConfirm`, `onCancel`.
