"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { NAV_GROUPS, isActivePath, type NavItem } from "@/components/layout/nav";

export interface SidebarNavProps {
  counts: Partial<Record<NonNullable<NavItem["countKey"]>, number>>;
  onNavigate?: () => void;
  idPrefix?: string;
  id?: string;
  collapsed?: boolean;
}

export function SidebarNav({ counts, onNavigate, idPrefix = "sidebar", id, collapsed = false }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <nav id={id} aria-label="Primary" className={cn("flex flex-col", collapsed ? "gap-3" : "gap-5")}>
      {NAV_GROUPS.map((group, groupIndex) => {
        const groupId = `${idPrefix}-${group.label.replace(/\W+/g, "-").toLowerCase()}`;
        return (
          <div
            key={group.label}
            className={cn(groupIndex > 0 && collapsed && "border-t-2 border-ink-subtle pt-3")}
          >
            <p
              id={groupId}
              className={
                collapsed
                  ? "sr-only"
                  : "mb-2 px-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-soft"
              }
            >
              {group.label}
            </p>
            <ul
              className={cn("flex flex-col", collapsed ? "items-center gap-1.5" : "gap-1.5")}
              aria-labelledby={groupId}
            >
              {group.items.map((item) => {
                const active = isActivePath(pathname, item.href);
                const Icon = item.icon;
                const count = item.countKey ? counts[item.countKey] : undefined;
                const accessibleName = `${item.label}${typeof count === "number" ? ` (${count})` : ""}`;
                return (
                  <li key={item.href} className={collapsed ? "w-full" : undefined}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? accessibleName : undefined}
                      className={cn(
                        "flex h-11 items-center gap-2.5 border-2 border-ink text-sm font-bold",
                        collapsed ? "w-full justify-center px-0" : "px-3",
                        active
                          ? "bg-accent text-accent-ink shadow-brutal-sm"
                          : "bg-surface text-sub hover:bg-muted hover:text-fg",
                      )}
                    >
                      <Icon size={18} strokeWidth={2.5} aria-hidden="true" className="shrink-0" />
                      {collapsed ? (
                        <span className="sr-only">{accessibleName}</span>
                      ) : (
                        <>
                          <span className="min-w-0 flex-1 truncate">{item.label}</span>
                          {typeof count === "number" ? (
                            <span
                              className={cn(
                                "inline-flex min-w-6 items-center justify-center border-2 border-ink px-1 py-0.5 font-mono text-[10px] font-bold leading-none",
                                active ? "bg-surface text-fg" : "bg-muted text-fg",
                              )}
                            >
                              {count}
                            </span>
                          ) : null}
                        </>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
