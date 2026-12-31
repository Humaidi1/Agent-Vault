"use client";

import { useRef } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { useAppState } from "@/providers/AppStateProvider";
import { ClientOrgSwitcher } from "@/components/layout/ClientOrgSwitcher";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { IconButton } from "@/components/ui/IconButton";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { currentUser } from "@/data/projects";
import { planInfo } from "@/data/seed";

export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { state } = useAppState();
  useFocusTrap(panelRef, open, onClose);

  if (!open) return null;

  const pendingApprovals = state.approvals.filter((approval) => approval.status === "pending").length;

  return (
    <div className="fixed inset-0 z-[80] lg:hidden print:hidden">
      <div className="absolute inset-0 bg-scrim" aria-hidden="true" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Workspace navigation"
        tabIndex={-1}
        className="absolute inset-y-0 left-0 flex w-[300px] max-w-[86vw] flex-col border-r-[3px] border-ink bg-surface shadow-brutal-lg outline-none"
      >
        <div className="flex items-center justify-between gap-3 border-b-[3px] border-ink bg-bg p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center border-2 border-ink bg-accent font-display text-base font-black text-accent-ink shadow-brutal-sm">
              AV
            </span>
            <div>
              <p className="font-display text-base font-black uppercase leading-none tracking-tight text-fg">AgentVault</p>
              <p className="mt-1 truncate font-mono text-[10px] font-bold uppercase tracking-wide text-soft">
                {state.brandName} · {planInfo.name}
              </p>
            </div>
          </div>
          <IconButton label="Close navigation" size="sm" onClick={onClose} data-autofocus>
            <X size={18} strokeWidth={2.5} aria-hidden="true" />
          </IconButton>
        </div>
        <div className="border-b-2 border-ink bg-muted px-4 py-3">
          <ClientOrgSwitcher idPrefix="mobile-org" onNavigate={onClose} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <SidebarNav
            idPrefix="mobile"
            onNavigate={onClose}
            counts={{ projects: state.projects.length, approvals: pendingApprovals, invoices: state.invoices.length }}
          />
        </div>
        <div className="flex flex-col gap-3 border-t-[3px] border-ink p-4">
          <Link
            href="/design-system"
            onClick={onClose}
            className="flex h-11 items-center border-2 border-ink bg-surface px-3 text-sm font-bold text-sub hover:bg-muted hover:text-fg"
          >
            Design System
          </Link>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-fg">{currentUser.name}</p>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wide text-soft">{currentUser.role} · You</p>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </div>
  );
}
