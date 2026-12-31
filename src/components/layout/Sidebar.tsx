"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CornerDownRight, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/cn";
import { DESIGN_SYSTEM_ITEM, isActivePath } from "@/components/layout/nav";
import { ClientOrgSwitcher } from "@/components/layout/ClientOrgSwitcher";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { useAppState } from "@/providers/AppStateProvider";
import { planInfo } from "@/data/seed";
import { Avatar } from "@/components/ui/Avatar";
import { IconButton } from "@/components/ui/IconButton";
import { currentUser } from "@/data/projects";
import { initialsOf } from "@/lib/format";

export interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const { state } = useAppState();
  const pendingApprovals = state.approvals.filter((approval) => approval.status === "pending").length;
  const activeDesignSystem = isActivePath(pathname, DESIGN_SYSTEM_ITEM.href);
  const DesignIcon = DESIGN_SYSTEM_ITEM.icon;

  return (
    <aside
      id="app-sidebar"
      data-collapsed={collapsed ? "true" : "false"}
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col border-r-[3px] border-ink bg-surface lg:flex print:hidden",
        collapsed ? "w-20" : "w-64",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2 border-b-[3px] border-ink bg-bg",
          collapsed ? "flex-col justify-center p-3" : "justify-between p-4",
        )}
      >
        <div className={cn("flex min-w-0 items-center gap-3", collapsed && "flex-col gap-2")}>
          <span className="flex size-11 shrink-0 items-center justify-center border-2 border-ink bg-accent font-display text-lg font-black text-accent-ink shadow-brutal-sm">
            AV
          </span>
          {!collapsed ? (
            <div className="min-w-0">
              <p className="font-display text-[15px] font-black uppercase leading-none tracking-tight text-fg">AgentVault</p>
              <p className="mt-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">Client ops OS</p>
            </div>
          ) : null}
        </div>
        <IconButton
          label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          size="sm"
          variant="outline"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-controls="primary-sidebar-nav"
        >
          {collapsed ? (
            <PanelLeftOpen size={17} strokeWidth={2.5} aria-hidden="true" />
          ) : (
            <PanelLeftClose size={17} strokeWidth={2.5} aria-hidden="true" />
          )}
        </IconButton>
      </div>

      {!collapsed ? (
        <div className="flex flex-col gap-3 border-b-2 border-ink bg-muted px-4 py-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">Workspace</p>
            <p
              className="mt-1 truncate font-display text-sm font-black uppercase tracking-tight text-fg"
              title={state.brandName}
            >
              {state.brandName}
            </p>
            <p className="mt-1 inline-flex items-center gap-1.5 border-2 border-ink bg-surface px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide text-fg">
              <span aria-hidden="true" className="size-2 border border-ink bg-accent" />
              {planInfo.name} plan
            </p>
          </div>
          <ClientOrgSwitcher idPrefix="sidebar-org" />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 border-b-2 border-ink bg-muted px-2 py-3">
          <span
            title={state.brandName}
            aria-label={`Workspace: ${state.brandName}`}
            role="img"
            className="flex size-10 items-center justify-center border-2 border-ink bg-surface font-mono text-[10px] font-bold uppercase tracking-wide text-fg shadow-brutal-sm"
          >
            {initialsOf(state.brandName)}
          </span>
          <span
            title={`${planInfo.name} plan`}
            className="inline-flex size-4 items-center justify-center border border-ink bg-accent"
          >
            <span className="sr-only">{planInfo.name} plan</span>
          </span>
        </div>
      )}

      <div className={cn("min-h-0 flex-1 overflow-y-auto", collapsed ? "p-3" : "p-4")}>
        <SidebarNav
          id="primary-sidebar-nav"
          collapsed={collapsed}
          counts={{
            projects: state.projects.length,
            approvals: pendingApprovals,
            invoices: state.invoices.length,
          }}
        />
      </div>

      <div
        className={cn(
          "flex flex-col border-t-[3px] border-ink",
          collapsed ? "items-center gap-2.5 p-2.5" : "gap-3 p-4",
        )}
      >
        <Link
          href={DESIGN_SYSTEM_ITEM.href}
          aria-current={activeDesignSystem ? "page" : undefined}
          aria-label={collapsed ? DESIGN_SYSTEM_ITEM.label : undefined}
          title={collapsed ? DESIGN_SYSTEM_ITEM.label : undefined}
          className={cn(
            "flex h-11 items-center gap-2.5 border-2 border-ink text-sm font-bold",
            collapsed ? "w-12 justify-center px-0" : "px-3",
            activeDesignSystem
              ? "bg-accent text-accent-ink shadow-brutal-sm"
              : "bg-surface text-sub hover:bg-muted hover:text-fg",
          )}
        >
          <DesignIcon size={18} strokeWidth={2.5} aria-hidden="true" />
          {collapsed ? (
            <span className="sr-only">{DESIGN_SYSTEM_ITEM.label}</span>
          ) : (
            <>
              <span className="flex-1">Design System</span>
              <CornerDownRight size={14} strokeWidth={2.5} aria-hidden="true" />
            </>
          )}
        </Link>
        {collapsed ? (
          <div
            title={`${currentUser.name} — ${currentUser.role}`}
            className="flex flex-col items-center gap-1 border-2 border-ink bg-bg p-2 shadow-brutal-sm"
          >
            <Avatar name={currentUser.name} tone="inverse" size="md" />
            <span className="sr-only">
              {currentUser.name}, {currentUser.role}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-3 border-2 border-ink bg-bg p-2.5 shadow-brutal-sm">
            <Avatar name={currentUser.name} tone="inverse" size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-fg">{currentUser.name}</p>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wide text-soft">
                {currentUser.role} · You
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
