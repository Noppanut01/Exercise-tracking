import { ICONS, type IconName } from "./icons";

export type { IconName };

type IconProps = {
  name: IconName;
  /** 16 chips/meta, 20 buttons/rows, 22–24 bars, 28–32 session. */
  size?: number;
  /** Fill the shape with currentColor (the lit streak flame). */
  filled?: boolean;
  /** Give a meaningful icon an accessible name; otherwise it's aria-hidden. */
  label?: string;
  className?: string;
};

export function Icon({ name, size = 20, filled = false, label, className = "" }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`block flex-none ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}
