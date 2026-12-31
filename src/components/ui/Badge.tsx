import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "accent" | "cyan" | "emerald" | "amber" | "coral" | "neutral" | "outline" | "inverse";

const TONE_CLASS: Record<BadgeTone, string> = {
  accent: "bg-accent text-accent-ink",
  cyan: "bg-cyan text-accent-ink",
  emerald: "bg-emerald text-accent-ink",
  amber: "bg-amber text-accent-ink",
  coral: "bg-coral text-accent-ink",
  neutral: "bg-muted text-fg",
  outline: "bg-surface text-fg",
  inverse: "bg-inverse text-bg",
};

export interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
  mono?: boolean;
}

export function Badge({ tone = "neutral", children, className, mono = true }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 border-2 border-ink px-2 py-0.5 text-[11px] font-bold leading-tight",
        mono ? "font-mono uppercase tracking-wide" : "font-body",
        TONE_CLASS[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
