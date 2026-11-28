import { Icon } from "./Icon";

type StatTileProps = {
  label: string;
  value: number | string;
  unit?: string;
  /** Hero only: one sub-line, e.g. "Longest 21 · rest days keep it going". */
  sub?: string;
  /** The current-streak tile: full width, warning-soft ground, filled flame. */
  hero?: boolean;
};

export function StatTile({ label, value, unit, sub, hero = false }: StatTileProps) {
  if (hero) {
    return (
      <div className="col-span-full flex items-center gap-4 p-5 rounded-lg bg-warning-soft min-w-0">
        <Icon name="streak" size={48} filled className="text-streak" />
        <div className="min-w-0">
          <div className="text-caption font-semibold text-on-warning-soft">{label}</div>
          <div className="text-num-hero tabular-nums text-ink">
            {value}
            {unit && <small className="ml-1 text-small font-medium text-ink-muted">{unit}</small>}
          </div>
          {sub && <div className="text-small text-on-warning-soft">{sub}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1 p-4 min-w-0 bg-surface-raised border-hairline border-border rounded-lg">
      <span className="text-caption font-semibold text-ink-muted">{label}</span>
      <span className="text-num-stat tabular-nums">
        {value}
        {unit && <small className="ml-1 text-small font-medium text-ink-muted">{unit}</small>}
      </span>
    </div>
  );
}
