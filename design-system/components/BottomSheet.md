# BottomSheet

A modal panel from the bottom edge on phones (a centred dialog at 768px and up). Use it for the day-detail editor, picking exercises, and row overflow actions.

## Use
- `surface-raised`, top corners `radius-xl`, a 40×4 grab handle, `shadow-3` over a `scrim`. It enters over `dur-slow` with `ease-enter`, sliding 24px and fading.
- Header: title (`heading`) and a Close IconButton. Content scrolls inside; actions are pinned at the bottom.
- Trap focus, close on Escape, on a scrim tap and on a swipe down, and return focus to the opener.

## Consumer provides
`title`, `open`, `onClose`, `children`, `actions`.
