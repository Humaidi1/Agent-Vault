import { cn } from "@/lib/cn";

export type ProgressTone = "accent" | "cyan" | "emerald" | "amber" | "coral";

const FILL_CLASS: Record<ProgressTone, string> = {
  accent: "bg-accent",
  cyan: "bg-cyan",
  emerald: "bg-emerald",
  amber: "bg-amber",
  coral: "bg-coral",
};

export interface ProgressProps {
  value: number;
  label: string;
  tone?: ProgressTone;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const HEIGHT = {
  sm: "h-2.5",
  md: "h-4",
  lg: "h-6",
} as const;

export function Progress({ value, label, tone = "accent", className, size = "md" }: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      aria-valuetext={`${Math.round(clamped)}%`}
      className={cn("w-full border-2 border-ink bg-muted", HEIGHT[size], className)}
    >
      <div
        className={cn("h-full", clamped > 0 && "border-r-2 border-ink", FILL_CLASS[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
