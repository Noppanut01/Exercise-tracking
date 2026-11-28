import { Icon } from "./Icon";

/** Hint and error lines shared by Input and Textarea. The error always carries the alert icon. */
export function FieldMessage({
  hint,
  hintId,
  error,
  errorId,
}: {
  hint?: string;
  hintId: string;
  error?: string;
  errorId: string;
}) {
  return (
    <>
      {hint && (
        <p id={hintId} className="text-caption text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="flex items-center gap-1 text-caption text-danger">
          <Icon name="alert" size={16} />
          {error}
        </p>
      )}
    </>
  );
}
