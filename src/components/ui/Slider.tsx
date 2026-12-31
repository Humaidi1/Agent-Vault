"use client";

import { cn } from "@/lib/cn";

export interface SliderProps {
  id: string;
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onValueChange: (value: number) => void;
  formatValue?: (value: number) => string;
  hint?: string;
  disabled?: boolean;
  className?: string;
}

export function Slider({
  id,
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  onValueChange,
  formatValue = (current) => String(current),
  hint,
  disabled = false,
  className,
}: SliderProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-fg">
          {label}
        </label>
        <output
          htmlFor={id}
          className="inline-flex h-8 min-w-14 items-center justify-center border-2 border-ink bg-accent px-2 font-mono text-sm font-bold text-accent-ink shadow-brutal-sm"
        >
          {formatValue(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="av-range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-describedby={hintId}
        aria-valuetext={formatValue(value)}
        onChange={(event) => onValueChange(Number(event.target.value))}
      />
      {hint ? (
        <p id={hintId} className="text-xs text-soft">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
