import { Icon } from "./Icon";

type ErrorBannerProps = {
  title: string;
  /** Say what happened and that nothing was lost. Never blame. */
  body?: string;
  onRetry?: () => void;
  retryLabel?: string;
  /** rest = a planned rest-day notice (rest-soft ground, moon icon). */
  tone?: "error" | "warning" | "rest";
};

const TONE = {
  error: "bg-danger-soft text-on-danger-soft",
  warning: "bg-warning-soft text-on-warning-soft",
  rest: "bg-rest-soft text-on-rest-soft",
};

export function ErrorBanner({ title, body, onRetry, retryLabel = "Retry", tone = "error" }: ErrorBannerProps) {
  const isError = tone === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className={
        "flex items-start gap-3 py-3 pr-3 pl-4 rounded-md text-small " +
        TONE[tone]
      }
    >
      <Icon name={tone === "rest" ? "rest" : "alert"} size={20} className="mt-1" />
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
