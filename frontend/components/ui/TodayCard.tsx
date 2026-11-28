import { Button } from "./Button";
import { Icon } from "./Icon";

export type TodayState = "pending" | "done" | "rest";

type TodayCardProps = {
  state: TodayState;
  completedSets?: { name: string; duration?: string; note?: string }[];
  restNote?: string;
  streak: number;
  /** Where "Log workout" / "Log another set" goes. */
  logHref: string;
  onRestDay?: () => void;
  restLoading?: boolean;
};

const CARD = "rounded-lg shadow-1 p-5";

export function TodayCard({
  state,
  completedSets = [],
  restNote,
  streak,
  logHref,
  onRestDay,
  restLoading = false,
}: TodayCardProps) {
  if (state === "done") {
    return (
      <section aria-label="Today" className={`${CARD} bg-primary-soft border-hairline border-transparent`}>
        <div className="text-caption font-semibold text-on-primary-soft">Today · workout done</div>
        <h2 className="mt-1 text-title">
          {completedSets.length} {completedSets.length === 1 ? "set" : "sets"} completed
        </h2>
        <ul className="mt-3 flex flex-col gap-2">
          {completedSets.map((s, i) => (
            <li key={i} className="flex items-center gap-3 p-3 rounded-md bg-surface-raised">
              <Icon name="check" size={20} className="text-success" />
              <b className="font-semibold min-w-0">{s.name}</b>
              {s.duration && <span className="ml-auto text-small text-ink-muted tabular-nums">{s.duration}</span>}
            </li>
          ))}
        </ul>
        <Button href={logHref} variant="secondary" size="sm" icon="plus" className="mt-3">
          Log another set
        </Button>
      </section>
    );
  }

  if (state === "rest") {
    return (
      <section aria-label="Today" className={`${CARD} bg-rest-soft border-hairline border-transparent text-on-rest-soft`}>
        <div className="flex items-center gap-1 text-caption font-semibold">
          <Icon name="rest" size={16} />
          Today · rest day
        </div>
        <h2 className="mt-1 text-title">Rest day, streak kept</h2>
        {restNote && <p className="mt-1">“{restNote}”</p>}
      </section>
    );
  }

  return (
    <section aria-label="Today" className={`${CARD} bg-surface-raised border-strong border-dashed border-warning`}>
      <div className="flex items-center gap-1 text-caption font-semibold text-warning">
        <Icon name="streak" size={16} />
        Today · not logged yet
      </div>
      <h2 className="mt-1 text-title">Ready when you are</h2>
      <p className="mt-1 text-ink-muted">
        {streak > 0 ? "Your streak is safe until midnight." : "Start a streak today."}
      </p>
      <div className="grid grid-cols-3 gap-2 mt-4">
        <Button href={logHref} size="lg" icon="plus" className="col-span-2">
          Log workout
        </Button>
        <Button variant="secondary" size="lg" icon="rest" onClick={onRestDay} loading={restLoading}>
          Rest
        </Button>
      </div>
    </section>
  );
}
