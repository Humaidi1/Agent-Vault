import type { ReactNode, ThHTMLAttributes } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/cn";

export function TableWrap({
  children,
  label,
  className,
  tableClassName,
  scrollClassName,
}: {
  children: ReactNode;
  label: string;
  className?: string;
  tableClassName?: string;
  scrollClassName?: string;
}) {
  return (
    <div className={cn("border-2 border-ink bg-surface shadow-brutal-sm", className)}>
      <div className={cn("overflow-x-auto", scrollClassName)}>
        <table aria-label={label} className={cn("w-full border-collapse text-left text-sm", tableClassName)}>
          {children}
        </table>
      </div>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="sticky top-0 z-10 bg-muted">{children}</thead>;
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y-2 divide-ink-subtle">{children}</tbody>;
}

export function TR({
  children,
  className,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <tr
      className={cn(onClick && "cursor-pointer hover:bg-muted", className)}
      onClick={onClick}
    >
      {children}
    </tr>
  );
}

export function TH({
  children,
  className,
  align = "left",
  ...rest
}: ThHTMLAttributes<HTMLTableCellElement> & { align?: "left" | "right" | "center" }) {
  return (
    <th
      scope="col"
      className={cn(
        "whitespace-nowrap border-b-2 border-ink bg-muted px-3 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-fg",
        align === "right" && "text-right",
        align === "center" && "text-center",
        align === "left" && "text-left",
        className,
      )}
      {...rest}
    >
      {children}
    </th>
  );
}

export interface SortableTHProps {
  children: ReactNode;
  active: boolean;
  direction: "asc" | "desc";
  onToggle: () => void;
  align?: "left" | "right" | "center";
  className?: string;
}

export function SortableTH({ children, active, direction, onToggle, align = "left", className }: SortableTHProps) {
  return (
    <th
      scope="col"
      aria-sort={active ? (direction === "asc" ? "ascending" : "descending") : "none"}
      className={cn(
        "whitespace-nowrap border-b-2 border-ink bg-muted px-2 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-fg",
        align === "right" && "text-right",
        align === "center" && "text-center",
        className,
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 border-2 border-transparent px-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-fg hover:border-ink hover:bg-surface",
          align === "right" && "flex-row-reverse",
        )}
      >
        <span>{children}</span>
        {active ? (
          direction === "asc" ? (
            <ArrowUp size={13} strokeWidth={3} aria-hidden="true" />
          ) : (
            <ArrowDown size={13} strokeWidth={3} aria-hidden="true" />
          )
        ) : (
          <ArrowUpDown size={13} strokeWidth={2.5} aria-hidden="true" className="text-soft" />
        )}
      </button>
    </th>
  );
}

export function TD({
  children,
  className,
  align = "left",
  colSpan,
}: {
  children: ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
  colSpan?: number;
}) {
  return (
    <td
      colSpan={colSpan}
      className={cn(
        "px-3 py-3 align-middle text-sub",
        align === "right" && "text-right",
        align === "center" && "text-center",
        className,
      )}
    >
      {children}
    </td>
  );
}
