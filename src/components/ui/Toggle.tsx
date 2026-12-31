"use client";

import { cn } from "@/lib/cn";

export interface ToggleProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/**
 * Accessible on/off switch. Uses role="switch" with aria-checked and a hard
 * square knob that snaps between states without soft transitions.
 */
export function Toggle({ checked, onCheckedChange, label, disabled = false, id, className }: ToggleProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "inline-flex h-10 w-[60px] shrink-0 items-center border-2 border-ink p-1 shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:cursor-not-allowed disabled:border-disabled disabled:bg-muted disabled:shadow-none",
        checked ? "bg-accent" : "bg-muted",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "block size-6 border-2 border-ink bg-surface transition-transform",
          checked ? "translate-x-[24px] bg-accent-ink" : "translate-x-0",
        )}
      />
    </button>
  );
}
