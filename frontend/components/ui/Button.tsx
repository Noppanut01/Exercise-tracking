import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
/** sm = 44px, md = 48px (default), lg = 64px (Today card actions). */
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary border-transparent hover:bg-primary-hover",
  secondary: "bg-surface-raised text-ink border-border-strong hover:bg-surface-muted",
  ghost: "bg-transparent text-ink border-transparent hover:bg-surface-muted",
  destructive: "bg-danger text-on-danger border-transparent hover:bg-danger-hover",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "min-h-tap-min px-4 rounded-md text-label",
  md: "min-h-tap-comfy px-5 rounded-md text-button",
  lg: "min-h-tap-session px-5 rounded-lg text-heading",
};

const BASE =
  "items-center gap-2 min-w-tap-min text-center border-hairline " +
  "transition duration-fast ease-standard active:scale-press " +
  "disabled:bg-surface-muted disabled:text-ink-subtle disabled:border-transparent disabled:cursor-not-allowed disabled:active:scale-100";

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  block?: boolean;
  /** "start" left-aligns icon and label (action lists in a sheet). */
  align?: "center" | "start";
  className?: string;
  children: ReactNode;
};

type ButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
    loading?: boolean;
    href?: undefined;
  };

type LinkButtonProps = CommonProps & { href: string; "aria-label"?: string };

export function buttonClasses({
  variant = "primary",
  size = "md",
  block = false,
  align = "center",
  className = "",
}: Pick<CommonProps, "variant" | "size" | "block" | "align" | "className">) {
  const justify = align === "start" ? "justify-start" : "justify-center";
  return `${BASE} ${justify} ${VARIANT[variant]} ${SIZE[size]} ${block ? "flex w-full" : "inline-flex"} ${className}`;
}

export function Button(props: ButtonProps | LinkButtonProps) {
  const { variant, size, icon, block, align, className, children } = props;
  const iconSize = size === "sm" ? 18 : 20;
  const classes = buttonClasses({ variant, size, block, align, className });

  if (props.href !== undefined) {
    return (
      <Link href={props.href} className={classes} aria-label={props["aria-label"]}>
        {icon && <Icon name={icon} size={iconSize} />}
        {children}
      </Link>
    );
  }

  const { loading = false, disabled, type = "button", ...rest } = props as ButtonProps;
  // strip CommonProps from the DOM props
  const domProps = { ...rest } as Record<string, unknown>;
  for (const k of ["variant", "size", "icon", "block", "align", "className", "children"]) delete domProps[k];

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${classes} ${loading ? "cursor-progress" : ""}`}
      {...domProps}
    >
      {loading ? (
        <span
          aria-hidden
          className="size-4 rounded-full border-strong border-current border-r-transparent motion-safe:animate-spin"
        />
      ) : (
        icon && <Icon name={icon} size={iconSize} />
      )}
      {children}
    </button>
  );
}
