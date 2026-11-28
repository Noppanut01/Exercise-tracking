import { Icon } from "./Icon";

type ErrorBannerProps = {
  title: string;
  /** Say what happened and that nothing was lost. Never blame. */
  body?: string;
  onRetry?: () => void;
  retryLabel?: string;
  tone?: "error" | "warning";
};

export function ErrorBanner({ title, body, onRetry, retryLabel = "Retry", tone = "error" }: ErrorBannerProps) {
  const isError = tone === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className={
        "flex items-start gap-3 py-3 pr-3 pl-4 rounded-md text-small " +
        (isError ? "bg-danger-soft text-on-danger-soft" : "bg-warning-soft text-on-warning-soft")
      }
    >
      <Icon name="alert" size={20} className="mt-1" />
      <div className="flex-1 min-w-0">
        <b className="block font-semibold">{title}</b>
        {body && <p>{body}</p>}
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 flex-none min-h-tap-min px-3 rounded-md border-hairline border-current bg-transparent text-label"
        >
          <Icon name="retry" size={16} />
          {retryLabel}
        </button>
      )}
    </div>
  );
}
