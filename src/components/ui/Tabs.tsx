"use client";

import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel: string;
  orientation?: "horizontal" | "vertical";
  className?: string;
  listClassName?: string;
  children?: ReactNode;
  panelClassName?: string;
  idPrefix?: string;
}

export function Tabs({
  items,
  value,
  onChange,
  ariaLabel,
  orientation = "horizontal",
  className,
  listClassName,
  children,
  panelClassName,
  idPrefix,
}: TabsProps) {
  const generated = useId();
  const prefix = idPrefix ?? `tabs-${generated.replace(/:/g, "")}`;
  const listRef = useRef<HTMLDivElement>(null);

  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const forward = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
    const backward = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";
    let nextIndex: number | null = null;
    if (event.key === forward) nextIndex = (index + 1) % items.length;
    else if (event.key === backward) nextIndex = (index - 1 + items.length) % items.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = items.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const target = items[nextIndex];
    if (!target) return;
    onChange(target.id);
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[nextIndex]?.focus();
  };

  const active = items.find((item) => item.id === value);

  return (
    <div className={cn("flex flex-col gap-4", orientation === "vertical" && "md:flex-row md:items-start", className)}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={ariaLabel}
        aria-orientation={orientation}
        className={cn(
          "flex shrink-0 gap-2",
          orientation === "horizontal"
            ? "flex-row overflow-x-auto pb-1"
            : "flex-row overflow-x-auto pb-1 md:w-56 md:flex-col md:overflow-visible md:pb-0",
          listClassName,
        )}
      >
        {items.map((item, index) => {
          const selected = item.id === value;
          return (
            <button
              key={item.id}
              id={`${prefix}-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${prefix}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(item.id)}
              onKeyDown={(event) => move(event, index)}
              className={cn(
                "inline-flex h-10 shrink-0 items-center justify-between gap-2 border-2 border-ink px-3 font-mono text-xs font-bold uppercase tracking-wide shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
                selected ? "bg-accent text-accent-ink" : "bg-surface text-fg",
                orientation === "vertical" && "md:w-full",
              )}
            >
              <span>{item.label}</span>
              {typeof item.count === "number" ? (
                <span
                  className={cn(
                    "inline-flex min-w-5 items-center justify-center border-2 border-ink px-1 py-0.5 text-[10px] leading-none",
                    selected ? "bg-surface text-fg" : "bg-muted text-fg",
                  )}
                >
                  {item.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {children !== undefined ? (
        <div
          id={`${prefix}-panel-${value}`}
          role="tabpanel"
          aria-labelledby={`${prefix}-tab-${value}`}
          tabIndex={0}
          className={cn("min-w-0 flex-1", panelClassName)}
        >
          {children}
          {active ? <span className="sr-only">Selected tab: {active.label}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
