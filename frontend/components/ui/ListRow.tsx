import type { ReactNode } from "react";

type ListRowProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Category icon tile or ReorderHandle. */
  lead?: ReactNode;
  /** Up to two 44px IconButtons. */
  actions?: ReactNode;
  /** Makes the row's main area a button that opens the item. */
  onPress?: () => void;
  pressLabel?: string;
};

export function ListRow({ title, subtitle, lead, actions, onPress, pressLabel }: ListRowProps) {
  const body = (
    <>
      {lead}
      <span className="flex-1 min-w-0">
        <span className="block text-body-strong truncate">{title}</span>
        {subtitle && <span className="block text-small text-ink-muted">{subtitle}</span>}
      </span>
    </>
  );

  return (
    <li className="flex items-center gap-3 min-h-tap-session py-2 pr-2 pl-4 border-t-hairline border-border first:border-t-0">
      {onPress ? (
        <button
          type="button"
          onClick={onPress}
          aria-label={pressLabel}
          className="flex flex-1 min-w-0 items-center gap-3 text-left rounded-md min-h-tap-min"
        >
          {body}
        </button>
      ) : (
        <div className="flex flex-1 min-w-0 items-center gap-3">{body}</div>
      )}
      {actions && <div className="flex items-center gap-1 flex-none">{actions}</div>}
    </li>
  );
}
