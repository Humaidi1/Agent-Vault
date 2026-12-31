import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ButtonVariant } from "@/components/ui/Button";

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-ink",
  secondary: "bg-surface text-fg",
  danger: "bg-coral text-accent-ink",
  outline: "bg-bg text-fg",
  ghost: "bg-muted text-fg",
};

const SIZE_CLASS = {
  sm: "size-10",
  md: "size-11",
  lg: "size-12",
} as const;

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  /** Required accessible name for icon-only controls. */
  label: string;
  variant?: ButtonVariant;
  size?: keyof typeof SIZE_CLASS;
  children: ReactNode;
  bordered?: boolean;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, variant = "secondary", size = "md", bordered = true, className, children, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center border-2 border-ink shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:translate-x-[3px] disabled:translate-y-[3px] disabled:cursor-not-allowed disabled:border-disabled disabled:bg-muted disabled:text-disabled disabled:shadow-none",
        VARIANT_CLASS[variant],
        SIZE_CLASS[size],
        !bordered && "border-transparent shadow-none active:translate-x-0 active:translate-y-0",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
