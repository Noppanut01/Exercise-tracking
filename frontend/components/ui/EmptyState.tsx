import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

type EmptyStateProps = {
  icon: IconName;
  title: string;
  /** One sentence that invites, not instructs. */
  body: string;
  /** One primary Button that fills the place. */
  action?: ReactNode;
};

export function EmptyState({ icon, title, body, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 text-center py-8 px-5 bg-surface-raised border-hairline border-border rounded-lg shadow-1">
      <div className="grid place-items-center size-empty-art rounded-full bg-primary-soft text-on-primary-soft mb-2">
        <Icon name={icon} size={32} />
      </div>
      <h2 className="text-heading">{title}</h2>
      <p className="text-body text-ink-muted mb-3">{body}</p>
      {action}
    </div>
  );
}
