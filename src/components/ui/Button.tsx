"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  BUTTON_SIZE_CLASS,
  BUTTON_VARIANT_CLASS,
  type ButtonSize,
  type ButtonVariant,
} from "@/lib/button-styles";

export type { ButtonSize, ButtonVariant } from "@/lib/button-styles";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingLabel?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    loadingLabel = "Working",
    leftIcon,
    rightIcon,
    fullWidth = false,
    className,
    children,
    disabled,
    type = "button",
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center gap-2 border-2 border-ink font-bold leading-none tracking-tight shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:translate-x-[3px] disabled:translate-y-[3px] disabled:cursor-not-allowed disabled:border-disabled disabled:bg-muted disabled:text-disabled disabled:shadow-none",
        BUTTON_VARIANT_CLASS[variant],
        BUTTON_SIZE_CLASS[size],
        fullWidth && "w-full",
        className,
      )}
      {...rest}
    >
      {loading ? (
        <LoaderCircle size={16} strokeWidth={2.5} className="animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      <span>{loading ? loadingLabel : children}</span>
      {!loading && rightIcon ? rightIcon : null}
    </button>
  );
});
