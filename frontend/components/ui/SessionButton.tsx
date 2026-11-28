import type { ButtonHTMLAttributes } from "react";
import { Icon, type IconName } from "./Icon";

type SessionButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className"> & {
  /** A verb, 1 to 3 words. */
  label: string;
  icon: IconName;
  variant?: "primary" | "secondary";
  loading?: boolean;
};

const VARIANT = {
  primary: "bg-primary text-on-primary border-transparent hover:bg-primary-hover",
  secondary: "bg-surface-raised text-ink border-border-strong hover:bg-surface-muted",
};

/** The one 88px full-width button of a workout session state. */
export function SessionButton({ label, icon, variant = "primary", loading = false, disabled, type = "button", ...rest }: SessionButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={
        "flex w-full items-center justify-center gap-3 min-h-tap-session-xl px-6 rounded-xl border-hairline text-button-xl text-center " +
        "transition duration-fast ease-standard motion-safe:active:scale-press " +
        "disabled:bg-surface-muted disabled:text-ink-subtle disabled:border-transparent disabled:cursor-not-allowed " +
        VARIANT[variant]
      }
      {...rest}
    >
      {loading ? (
        <span aria-hidden className="size-6 rounded-full border-strong border-current border-r-transparent motion-safe:animate-spin" />
      ) : (
        <Icon name={icon} size={28} />
      )}
      {label}
    </button>
  );
}
