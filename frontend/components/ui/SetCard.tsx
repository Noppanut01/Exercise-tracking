import Link from "next/link";
import type { ExerciseCategory } from "@/types";
import { Button } from "./Button";
import { CategoryChip } from "./CategoryChip";
import { Icon } from "./Icon";

type SetCardProps = {
  name: string;
  exerciseCount: number;
  estMinutes: number;
  timesDone: number;
  categories: ExerciseCategory[];
  /** Start goes straight to the session. */
  startHref: string;
  /** The whole card and the edit button open the editor. */
  editHref: string;
};

const MAX_CHIPS = 3;

export function SetCard({ name, exerciseCount, estMinutes, timesDone, categories, startHref, editHref }: SetCardProps) {
  const shown = categories.slice(0, MAX_CHIPS);
  const more = categories.length - shown.length;

  return (
    <article className="relative p-4 bg-surface-raised border-hairline border-border rounded-lg shadow-1 transition duration-fast ease-standard hover:shadow-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-heading">
            {/* Stretched link: the whole card opens the editor. */}
            <Link href={editHref} className="after:absolute after:inset-0 after:rounded-lg">
              {name}
            </Link>
          </h2>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-small text-ink-muted tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Icon name="sets" size={16} />
              {exerciseCount} {exerciseCount === 1 ? "exercise" : "exercises"}
            </span>
            {exerciseCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <Icon name="timer" size={16} />≈ {estMinutes} min
              </span>
            )}
            {timesDone > 0 && <span>Done {timesDone}×</span>}
          </div>
        </div>
        <Link
          href={editHref}
          aria-label={`Edit ${name}`}
          className="relative z-10 inline-grid place-items-center flex-none size-tap-min rounded-full text-ink hover:bg-surface-muted"
        >
          <Icon name="edit" size={20} />
        </Link>
      </div>

      {shown.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {shown.map((c) => (
            <CategoryChip key={c} form="badge" category={c} />
          ))}
          {more > 0 && <span className="text-caption font-semibold text-ink-muted">+{more}</span>}
        </div>
      )}

      {exerciseCount > 0 && (
        <div className="relative z-10 flex gap-2 mt-4">
          <Button href={startHref} size="sm" icon="play" aria-label={`Start ${name}`}>
            Start
          </Button>
        </div>
      )}
    </article>
  );
}
