"use client";

import { useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { IconButton } from "@/components/ui/IconButton";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function Drawer({ open, onClose, title, eyebrow, children, footer, className }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useFocusTrap(panelRef, open, onClose);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] print:hidden">
      <div className="absolute inset-0 bg-scrim" aria-hidden="true" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "absolute inset-y-0 right-0 z-10 flex w-full flex-col border-l-[3px] border-ink bg-surface text-fg shadow-brutal-lg outline-none sm:w-[480px] sm:max-w-full",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b-[3px] border-ink bg-surface p-4 sm:p-5">
          <div className="min-w-0">
            {eyebrow ? (
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{eyebrow}</p>
            ) : null}
            <h2 id={titleId} className="mt-1 font-display text-xl font-black uppercase leading-tight tracking-tight text-fg">
              {title}
            </h2>
          </div>
          <IconButton label="Close drawer" size="sm" onClick={onClose} data-autofocus>
            <X size={18} strokeWidth={2.5} aria-hidden="true" />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t-[3px] border-ink bg-muted p-4 sm:p-5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
