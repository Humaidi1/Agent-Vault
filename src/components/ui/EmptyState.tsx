import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/cn";

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, icon: Icon = Inbox, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 border-2 border-dashed border-ink bg-surface p-6 shadow-brutal-sm sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center border-2 border-ink bg-muted text-fg">
          <Icon size={20} strokeWidth={2.5} aria-hidden="true" />
        </span>
        <div>
          <p className="font-display text-base font-black uppercase tracking-tight text-fg">{title}</p>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-sub">{description}</p>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
