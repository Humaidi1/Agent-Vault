"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { DESIGN_SYSTEM_ITEM, NAV_GROUPS } from "@/components/layout/nav";
import { seedClients } from "@/data/projects";
import { getClientName } from "@/data/selectors";
import { useAppState } from "@/providers/AppStateProvider";
import { APPROVAL_STATUS_LABEL, PROJECT_STATUS_LABEL } from "@/lib/status";
import { cn } from "@/lib/cn";

interface CommandEntry {
  id: string;
  group: string;
  label: string;
  hint: string;
  href: string;
  keywords: string;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_ACTIONS = [
  {
    key: "new-invoice",
    label: "New invoice",
    hint: "Open a draft invoice form",
    href: "/invoices?new=1",
    keywords: "create invoice billing draft",
  },
  {
    key: "new-project",
    label: "New project",
    hint: "Create a client project",
    href: "/projects?new=1",
    keywords: "create project client engagement",
  },
  {
    key: "invite-member",
    label: "Invite teammate",
    hint: "Open the invite modal",
    href: "/team?invite=1",
    keywords: "team seat member invite client viewer",
  },
  {
    key: "webhooks",
    label: "Webhook deliveries",
    hint: "Audit log → Webhook Deliveries tab",
    href: "/audit-log?tab=webhooks",
    keywords: "audit webhook deliveries integration payload",
  },
  {
    key: "export-usage",
    label: "Export usage CSV",
    hint: "Open the usage ledger to export",
    href: "/usage#ledger",
    keywords: "usage csv token export ledger",
  },
] as const;

/**
 * Ctrl+K / Cmd+K command search over seeded pages, client orgs, projects,
 * approvals and quick actions. Navigation uses the same query-param deep links
 * as the rest of the portal; no network search is performed.
 */
export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const { state } = useAppState();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  const entries = useMemo<CommandEntry[]>(() => {
    const items: CommandEntry[] = [];

    NAV_GROUPS.forEach((group) => {
      group.items.forEach((item) => {
        items.push({
          id: `page-${item.label.toLowerCase().replace(/\W+/g, "-")}`,
          group: "Pages",
          label: item.label,
          hint: group.label,
          href: item.href,
          keywords: `${item.label} ${group.label} page`,
        });
      });
    });

    items.push({
      id: "page-design-system",
      group: "Pages",
      label: DESIGN_SYSTEM_ITEM.label,
      hint: "Live component matrix",
      href: DESIGN_SYSTEM_ITEM.href,
      keywords: "design system components tokens matrix",
    });

    QUICK_ACTIONS.forEach((action) => {
      items.push({
        id: `action-${action.key}`,
        group: "Quick actions",
        label: action.label,
        hint: action.hint,
        href: action.href,
        keywords: action.keywords,
      });
    });

    seedClients.forEach((client) => {
      items.push({
        id: `client-${client.id}`,
        group: "Client orgs",
        label: client.name,
        hint: `${client.industry} · filtered projects`,
        href: `/projects?client=${client.id}`,
        keywords: `${client.name} ${client.industry} client org`,
      });
    });

    state.projects.forEach((project) => {
      const client = getClientName(project.clientId);
      items.push({
        id: `project-${project.id}`,
        group: "Projects",
        label: project.name,
        hint: `${client} · ${PROJECT_STATUS_LABEL[project.status]}`,
        href: `/projects?project=${project.id}`,
        keywords: `${project.name} ${client} ${PROJECT_STATUS_LABEL[project.status]} project`,
      });
    });

    state.approvals.forEach((approval) => {
      const client = getClientName(approval.clientId);
      items.push({
        id: `approval-${approval.id}`,
        group: "Approvals",
        label: approval.artifactTitle,
        hint: `${client} · ${approval.version} · ${APPROVAL_STATUS_LABEL[approval.status]}`,
        href: `/approvals?artifact=${approval.id}`,
        keywords: `${approval.artifactTitle} ${client} ${approval.version} ${APPROVAL_STATUS_LABEL[approval.status]} approval`,
      });
    });

    return items;
  }, [state.projects, state.approvals]);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!normalizedQuery) return entries;
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    return entries.filter((entry) => {
      const haystack = `${entry.label} ${entry.hint} ${entry.keywords} ${entry.group}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }, [entries, normalizedQuery]);

  const grouped = useMemo(() => {
    const groups: Array<{ label: string; items: Array<{ entry: CommandEntry; index: number }> }> = [];
    filtered.forEach((entry, index) => {
      let group = groups.find((item) => item.label === entry.group);
      if (!group) {
        group = { label: entry.group, items: [] };
        groups.push(group);
      }
      group.items.push({ entry, index });
    });
    return groups;
  }, [filtered]);

  const activeEntry = filtered[activeIndex] ?? filtered[0];

  const navigate = (href: string) => {
    onClose();
    router.push(href);
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setActiveIndex(0);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filtered.length > 0) setActiveIndex((current) => (current + 1) % filtered.length);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filtered.length > 0) setActiveIndex((current) => (current - 1 + filtered.length) % filtered.length);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const target = filtered[activeIndex] ?? filtered[0];
      if (target) navigate(target.href);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Search workspace"
      description="Jump to pages, client orgs, projects, approvals and quick actions. Use the arrow keys and Enter to open a result."
      size="md"
    >
      <div className="flex flex-col gap-4">
        <Input
          ref={inputRef}
          id="command-palette-input"
          label="Search pages, projects and actions"
          type="search"
          value={query}
          placeholder="e.g. Kestrel, invoice, webhook..."
          autoComplete="off"
          role="combobox"
          aria-expanded="true"
          aria-controls="command-results"
          aria-autocomplete="list"
          aria-activedescendant={activeEntry ? `command-option-${activeEntry.id}` : undefined}
          hint="Ctrl+K or Cmd+K opens this palette from any workspace page."
          onChange={(event) => handleQueryChange(event.target.value)}
          onKeyDown={handleKeyDown}
        />

        <div
          id="command-results"
          role="listbox"
          aria-label="Search results"
          className="flex max-h-[46vh] flex-col gap-4 overflow-y-auto"
        >
          {grouped.length === 0 ? (
            <div className="border-2 border-dashed border-ink bg-muted p-4 text-sm leading-relaxed text-sub">
              No matches for &quot;{query.trim()}&quot;. Try a client name, project title or keyword like &quot;invoice&quot;.
            </div>
          ) : (
            grouped.map((group) => (
              <div key={group.label} role="group" aria-label={group.label} className="flex flex-col gap-1.5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">{group.label}</p>
                <ul className="flex flex-col gap-1.5">
                  {group.items.map(({ entry, index }) => {
                    const active = activeEntry?.id === entry.id;
                    return (
                      <li key={entry.id} role="none">
                        <button
                          type="button"
                          role="option"
                          id={`command-option-${entry.id}`}
                          aria-selected={active}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => navigate(entry.href)}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 border-2 border-ink px-3 py-2 text-left",
                            active ? "bg-accent text-accent-ink shadow-brutal-sm" : "bg-surface text-fg hover:bg-muted",
                          )}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-bold">{entry.label}</span>
                            <span
                              className={cn(
                                "mt-0.5 block truncate font-mono text-[10px] uppercase tracking-wide",
                                active ? "text-accent-ink" : "text-soft",
                              )}
                            >
                              {entry.hint}
                            </span>
                          </span>
                          <ArrowRight size={15} strokeWidth={2.5} aria-hidden="true" className="shrink-0" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </div>

        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t-2 border-ink-subtle pt-3 font-mono text-[10px] font-bold uppercase tracking-wide text-soft">
          <span className="inline-flex items-center gap-1.5">
            <Search size={12} strokeWidth={2.5} aria-hidden="true" />
            {query.trim() ? `Filtered: ${filtered.length}` : "Type to filter"}
          </span>
          <span>↑ ↓ move</span>
          <span>Enter open</span>
          <span>Esc close</span>
        </p>
      </div>
    </Modal>
  );
}
