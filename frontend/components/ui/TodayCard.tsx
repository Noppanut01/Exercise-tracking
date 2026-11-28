import { Button } from "./Button";
import { IconButton } from "./IconButton";
import { Icon } from "./Icon";

export type TodayState = "pending" | "done" | "rest";

type TodayCardProps = {
  state: TodayState;
  completedSets?: { name: string; duration?: string; note?: string }[];
  /** Activities logged by hand (a run, a game). Each can be removed. */
  activities?: { id: string; name: string; detail: string }[];
  restNote?: string;
  streak: number;
  /** Where "Log workout" / "Log another set" goes. */
  logHref: string;
  onRestDay?: () => void;
  restLoading?: boolean;
  /** Opens the "Log activity" sheet. */
  onLogActivity?: () => void;
  /** Asks to remove an activity (the consumer confirms first). */
  onRemoveActivity?: (id: string) => void;
};

function doneTitle(sets: number, activities: number) {
  const parts = [
    sets > 0 && `${sets} ${sets === 1 ? "set" : "sets"}`,
    activities > 0 && `${activities} ${activities === 1 ? "activity" : "activities"}`,
  ].filter(Boolean);
  return `${parts.join(" · ")} done`;
}

const CARD = "rounded-lg shadow-1 p-5";

export function TodayCard({
  state,
  completedSets = [],
  activities = [],
  restNote,
  streak,
  logHref,
  onRestDay,
  restLoading = false,
  onLogActivity,
  onRemoveActivity,
}: TodayCardProps) {
  if (state === "done") {
    return (
      <section aria-label="Today" className={`${CARD} bg-primary-soft border-hairline border-transparent`}>
        <div className="text-caption font-semibold text-on-primary-soft">Today · workout done</div>
        <h2 className="mt-1 text-title">{doneTitle(completedSets.length, activities.length)}</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {completedSets.map((s, i) => (
            <li key={i} className="flex items-center gap-3 p-3 rounded-md bg-surface-raised">
              <Icon name="check" size={20} className="text-success" />
              <b className="font-semibold min-w-0">{s.name}</b>
              {s.duration && <span className="ml-auto text-small text-ink-muted tabular-nums">{s.duration}</span>}
            </li>
          ))}
          {activities.map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-1 pr-1 pl-3 rounded-md bg-surface-raised">
              <Icon name="check" size={20} className="text-success" />
              <span className="flex-1 min-w-0">
                <b className="block font-semibold">{a.name}</b>
                <span className="block text-small text-ink-muted tabular-nums">{a.detail}</span>
              </span>
              {onRemoveActivity && (
                <IconButton icon="close" variant="ghost" aria-label={`Remove ${a.name}`} onClick={() => onRemoveActivity(a.id)} />
              )}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2 mt-3">
          <Button href={logHref} variant="secondary" size="sm" icon="plus">
            {completedSets.length > 0 ? "Log another set" : "Log a set"}
          </Button>
          {onLogActivity && (
            <Button variant="secondary" size="sm" icon="timer" onClick={onLogActivity}>
              Log activity
            </Button>
          )}
        </div>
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
        {onLogActivity && (
          <Button variant="secondary" size="sm" icon="timer" className="mt-3" onClick={onLogActivity}>
            Log activity
          </Button>
        )}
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
        {onLogActivity && (
          <Button variant="secondary" size="lg" icon="timer" className="col-span-3" onClick={onLogActivity}>
            Log activity
          </Button>
        )}
      </div>
    </section>
  );
}
