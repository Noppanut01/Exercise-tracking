import type { ButtonHTMLAttributes } from "react";
import { Icon, type IconName } from "./Icon";

export type IconButtonVariant = "ghost" | "outline" | "primary" | "danger";

const VARIANT: Record<IconButtonVariant, string> = {
  ghost: "bg-transparent text-ink border-transparent hover:bg-surface-muted",
  outline: "bg-surface-raised text-ink border-border-strong hover:bg-surface-muted",
  primary: "bg-primary text-on-primary border-transparent hover:bg-primary-hover",
  danger: "bg-transparent text-danger border-transparent hover:bg-surface-muted",
};

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  icon: IconName;
  /** Required: an icon button with no label is a bug. */
  "aria-label": string;
  variant?: IconButtonVariant;
  /** 44px everywhere, 64px inside a workout session. */
  session?: boolean;
  iconSize?: number;
};

export function IconButton({
  icon,
  variant = "ghost",
  session = false,
  iconSize,
  className = "",
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={
        `inline-grid place-items-center flex-none rounded-full border-hairline ` +
        `transition-colors duration-fast ease-standard ` +
        `disabled:text-ink-subtle disabled:bg-transparent disabled:cursor-not-allowed ` +
        `${session ? "size-tap-session" : "size-tap-min"} ${VARIANT[variant]} ${className}`
      }
      {...rest}
    >
      <Icon name={icon} size={iconSize ?? (session ? 28 : 20)} />
    </button>
  );
}
