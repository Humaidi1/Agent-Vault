"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, Settings, Star } from "lucide-react";
import { navLabelForPath } from "@/components/layout/nav";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { IconButton } from "@/components/ui/IconButton";
import { DEMO_REPO_URL } from "@/lib/site";

export interface TopbarProps {
  onOpenNav: () => void;
  onOpenSearch: () => void;
}

export function Topbar({ onOpenNav, onOpenSearch }: TopbarProps) {
  const pathname = usePathname();
  const label = navLabelForPath(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b-[3px] border-ink bg-bg px-4 sm:px-6 xl:px-8 print:hidden">
      <div className="flex min-w-0 items-center gap-3">
        <IconButton label="Open navigation" className="lg:hidden" onClick={onOpenNav}>
          <Menu size={20} strokeWidth={2.5} aria-hidden="true" />
        </IconButton>
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-soft">Workspace / {label}</p>
          <p className="truncate font-display text-sm font-black uppercase tracking-tight text-fg sm:text-base">{label}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search workspace (Ctrl+K)"
          aria-keyshortcuts="Control+K Meta+K"
          title="Search workspace (Ctrl+K)"
          className="inline-flex h-11 items-center gap-2 border-2 border-ink bg-surface px-2.5 text-fg shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          <Search size={18} strokeWidth={2.5} aria-hidden="true" />
          <span className="hidden font-mono text-[11px] font-bold uppercase tracking-wide xl:inline">Search</span>
          <kbd className="hidden border-2 border-ink bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold text-fg xl:inline">
            Ctrl K
          </kbd>
        </button>
        <span className="hidden items-center gap-2 border-2 border-ink bg-amber px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wide text-accent-ink md:inline-flex">
          <span aria-hidden="true" className="size-2 border border-ink bg-accent-ink" />
          Demo workspace · local data
        </span>
        {DEMO_REPO_URL ? (
          <a
            href={DEMO_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Star AgentVault on GitHub (opens in a new tab)"
            className="hidden h-11 items-center gap-2 border-2 border-ink bg-accent px-2.5 font-mono text-[11px] font-bold uppercase tracking-wide text-accent-ink shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none sm:inline-flex"
          >
            <Star size={18} strokeWidth={2.5} aria-hidden="true" />
            <span className="hidden xl:inline">Star</span>
          </a>
        ) : null}
        <ThemeToggle />
        <Link
          href="/settings"
          aria-label="Open workspace settings"
          title="Workspace settings"
          className="inline-flex size-11 items-center justify-center border-2 border-ink bg-surface text-fg shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          <Settings size={18} strokeWidth={2.5} aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
