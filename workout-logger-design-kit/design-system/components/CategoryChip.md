# CategoryChip

Five categories, each with its own colour pair and icon: **Strength** (`strength`), **Cardio** (`cardio`), **Flexibility** (`flexibility`), **Sports** (`sports`), **Other** (`other`).

## Forms
- **Badge** (`wl-chip`): a static label on cards and rows. `cat-*` text and icon on `cat-*-soft`.
- **Icon tile** (`wl-cat-icon`): a 44px tile leading an exercise row.
- **Filter chip** (`wl-filter`): a toggle above the exercise library, 44px tall, with a `cat-*` dot. When selected it inverts to `ink` with `surface-raised` text, so the selection never depends on the category colour.

## Rules
- Category colour means category, nothing else. Never use `cat-*` for status, and never use `danger` or `success` for a category.
- Always show the word or the icon with the colour; the five hues are not meant to be told apart by colour alone.
