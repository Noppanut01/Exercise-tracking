import type { ExerciseCategory } from "@/types";
import { Icon } from "./Icon";

/** Category colour means category only, and always comes with the word or the icon. */
export const CATEGORY_META: Record<
  ExerciseCategory,
  { label: string; text: string; soft: string; dot: string }
> = {
  strength: { label: "Strength", text: "text-cat-strength", soft: "bg-cat-strength-soft", dot: "bg-cat-strength" },
  cardio: { label: "Cardio", text: "text-cat-cardio", soft: "bg-cat-cardio-soft", dot: "bg-cat-cardio" },
  flexibility: { label: "Flexibility", text: "text-cat-flexibility", soft: "bg-cat-flexibility-soft", dot: "bg-cat-flexibility" },
  sports: { label: "Sports", text: "text-cat-sports", soft: "bg-cat-sports-soft", dot: "bg-cat-sports" },
  other: { label: "Other", text: "text-cat-other", soft: "bg-cat-other-soft", dot: "bg-cat-other" },
};

export const CATEGORY_ORDER: ExerciseCategory[] = ["strength", "cardio", "flexibility", "sports", "other"];

type BadgeProps = { form: "badge"; category: ExerciseCategory };
type IconTileProps = { form: "icon"; category: ExerciseCategory };
type FilterProps = {
  form: "filter";
  /** Omit for the "All" chip. */
  category?: ExerciseCategory;
  label?: string;
  pressed: boolean;
  onClick: () => void;
  /** Use "radio" when the chips pick exactly one value (a form field). */
  role?: "radio";
};

export function CategoryChip(props: BadgeProps | IconTileProps | FilterProps) {
  if (props.form === "badge") {
    const m = CATEGORY_META[props.category];
    return (
      <span className={`inline-flex items-center gap-1 py-1 pr-3 pl-2 rounded-full text-caption font-semibold whitespace-nowrap ${m.soft} ${m.text}`}>
        <Icon name={props.category} size={16} />
        {m.label}
      </span>
    );
  }

  if (props.form === "icon") {
    const m = CATEGORY_META[props.category];
    return (
      <span
        className={`grid place-items-center size-tap-min rounded-md flex-none ${m.soft} ${m.text}`}
        role="img"
        aria-label={m.label}
      >
        <Icon name={props.category} size={22} />
      </span>
    );
  }

  const m = props.category ? CATEGORY_META[props.category] : null;
  const isRadio = props.role === "radio";
  return (
    <button
      type="button"
      role={props.role}
      aria-pressed={isRadio ? undefined : props.pressed}
      aria-checked={isRadio ? props.pressed : undefined}
      onClick={props.onClick}
      className={
        "inline-flex items-center gap-2 min-h-tap-min px-4 rounded-full border-hairline text-label whitespace-nowrap " +
        "transition-colors duration-fast ease-standard " +
        (props.pressed
          ? "bg-ink border-ink text-surface-raised"
          : "bg-surface-raised border-border-strong text-ink hover:bg-surface-muted")
      }
    >
      {m && <i aria-hidden className={`size-dot rounded-full ${m.dot}`} />}
      {props.label ?? m?.label}
    </button>
  );
}
