# Skeleton

Placeholder shapes while data loads, matching the layout that is coming (stat tiles, list rows), never a spinner over the whole screen.

## Use
`surface-muted` blocks with `radius-sm`, plus a soft shimmer that is turned off under reduced motion. Show skeletons after 300ms of waiting, not immediately. Mark the region `aria-busy="true"`.

## Consumer provides
The shape layout. Reuse the real component's padding and sizes.
