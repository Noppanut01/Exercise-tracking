# ExerciseCard

An exercise shown as a card: in a grid on wide screens, or when picking an exercise to add to a set. In the narrow library list use ListRow.

## Anatomy
A category icon tile, the name (`body-strong`), a category chip, an optional description (2 lines, then truncated) and a trailing `edit` or `plus` IconButton, depending on context.

## Consumer provides
`name`, `category`, `description`, and `action` (`edit` | `add`).
