"use client";

import { Suspense, useId } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Building2, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { seedClients } from "@/data/projects";

export interface ClientOrgSwitcherProps {
  idPrefix?: string;
  className?: string;
  onNavigate?: () => void;
}

interface SwitcherControlProps {
  idPrefix?: string;
  className?: string;
  activeClientId: string;
  onChange: (next: string) => void;
}

function SwitcherControl({ idPrefix, className, activeClientId, onChange }: SwitcherControlProps) {
  const generatedId = useId();
  const selectId = `${idPrefix ?? "client-org"}-${generatedId.replace(/:/g, "")}`;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={selectId}
        className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft"
      >
        <Building2 size={12} strokeWidth={2.5} aria-hidden="true" />
        Client org
      </label>
      <div className="relative">
        <select
          id={selectId}
          value={activeClientId}
          title="Switch client org — opens projects filtered to that client"
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-full appearance-none border-2 border-ink bg-surface pl-2.5 pr-8 text-xs font-bold text-fg shadow-brutal-sm"
        >
          <option value="all">All client orgs</option>
          {seedClients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          strokeWidth={2.5}
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-fg"
        />
      </div>
    </div>
  );
}

function ClientOrgSwitcherInner({ idPrefix, className, onNavigate }: ClientOrgSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const clientParam = searchParams.get("client");
  const validClientParam =
    clientParam && seedClients.some((client) => client.id === clientParam) ? clientParam : "all";
  const activeClientId = pathname === "/projects" ? validClientParam : "all";

  const handleChange = (next: string) => {
    const params = new URLSearchParams();
    if (next !== "all") params.set("client", next);
    const query = params.toString();
    onNavigate?.();
    router.push(query ? `/projects?${query}` : "/projects");
  };

  return (
    <SwitcherControl
      idPrefix={idPrefix}
      className={className}
      activeClientId={activeClientId}
      onChange={handleChange}
    />
  );
}

/**
 * Client organization switcher used in the desktop sidebar and mobile drawer.
 * Selecting an org opens /projects filtered to that client via the URL, so the
 * choice is shareable, SSR-safe and never pretends to change auth scope.
 */
export function ClientOrgSwitcher(props: ClientOrgSwitcherProps) {
  return (
    <Suspense
      fallback={
        <SwitcherControl
          idPrefix={props.idPrefix}
          className={props.className}
          activeClientId="all"
          onChange={() => undefined}
        />
      }
    >
      <ClientOrgSwitcherInner {...props} />
    </Suspense>
  );
}
