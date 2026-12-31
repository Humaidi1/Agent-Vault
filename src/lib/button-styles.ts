import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "danger" | "outline" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

export const BUTTON_VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-ink",
  secondary: "bg-surface text-fg",
  danger: "bg-coral text-accent-ink",
  outline: "bg-bg text-fg",
  ghost: "bg-muted text-fg",
};

export const BUTTON_SIZE_CLASS: Record<ButtonSize, string> = {
  sm: "h-10 px-3 text-xs",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-5 text-base",
};

/** Shared class recipe so links can look and press like buttons (server-safe). */
export function buttonClass({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}): string {
  return cn(
    "inline-flex shrink-0 select-none items-center justify-center gap-2 border-2 border-ink font-bold leading-none tracking-tight shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
    BUTTON_VARIANT_CLASS[variant],
    BUTTON_SIZE_CLASS[size],
    fullWidth && "w-full",
    className,
  );
}
