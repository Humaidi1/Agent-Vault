import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padded?: boolean;
  shadow?: "sm" | "md" | "lg" | "none";
}

const SHADOW_CLASS = {
  sm: "shadow-brutal-sm",
  md: "shadow-brutal-md",
  lg: "shadow-brutal-lg",
  none: "shadow-none",
} as const;

export function Card({ children, className, padded = true, shadow = "sm", ...rest }: CardProps) {
  return (
    <div
      className={cn("[border-width:var(--av-border)] border-ink bg-surface text-fg", SHADOW_CLASS[shadow], padded && "p-4 sm:p-5", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="font-display text-lg font-black uppercase leading-tight tracking-tight text-fg">{title}</h2>
        {description ? <p className="mt-1 text-sm leading-relaxed text-sub">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}
