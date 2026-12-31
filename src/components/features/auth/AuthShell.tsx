import type { ReactNode } from "react";
import { ShieldCheck, Sparkles, Workflow, type LucideIcon } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { seedClients } from "@/data/projects";

const STAT_ROWS: Array<{ index: string; label: string; icon: LucideIcon }> = [
  { index: "01", label: "Client projects, deliverables and approval threads in one shared workspace", icon: Workflow },
  { index: "02", label: "Token usage, cache hit ratio and quota meters derived from one ledger", icon: Sparkles },
  { index: "03", label: "Invoices, API keys, vault prompts and audit events without tab sprawl", icon: ShieldCheck },
];

/**
 * Shared split-screen auth chrome. Left: inverse ink panel with blueprint grid,
 * accent blocks, wordmark, stats and a fictional client testimonial. Right:
 * canvas panel with the theme toggle and the form card. Collapses to a compact
 * top banner below the lg breakpoint.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  const kestrel = seedClients[0];

  return (
    <div className="grid min-h-screen w-full grid-cols-1 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <section
        aria-label="About AgentVault"
        className="av-blueprint relative flex flex-col justify-between overflow-hidden border-b-[3px] border-ink p-5 text-bg sm:p-8 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r-[3px] lg:p-10 xl:p-14"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 top-24 hidden rotate-6 lg:block"
        >
          <div className="size-40 border-[3px] border-ink bg-accent shadow-brutal-md" />
          <div className="mt-4 ml-16 size-20 border-[3px] border-ink bg-cyan shadow-brutal-sm" />
          <div className="mt-4 -ml-24 size-14 border-[3px] border-ink bg-coral shadow-brutal-sm" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -left-10 hidden size-44 border-[3px] border-ink bg-accent lg:block"
        />

        <div className="relative flex flex-col gap-4 lg:gap-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="inline-flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-flex size-9 items-center justify-center border-2 border-ink bg-accent font-display text-sm font-black text-accent-ink shadow-brutal-sm"
              >
                AV
              </span>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-bg">
                AI agency client portal
              </span>
            </p>
            <span className="inline-flex items-center border-2 border-ink bg-accent px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent-ink">
              Demo workspace
            </span>
          </div>

          <div>
            <h1 className="font-display text-[2.75rem] font-black uppercase leading-[0.86] tracking-tight text-bg sm:text-6xl lg:text-7xl xl:text-[5.5rem]">
              Agent
              <br />
              Vault
            </h1>
            <p className="mt-4 max-w-md text-sm font-bold leading-relaxed text-bg sm:text-base lg:hidden">
              Projects, approvals, token usage, invoices and prompt vaults in one brutal, calm client portal.
            </p>
            <p className="mt-6 hidden max-w-md text-base leading-relaxed text-bg lg:block xl:text-lg">
              The Neo-Brutalist client portal for AI agencies. Ship projects, collect approvals, meter token spend and
              invoice retainers — all in one sharp, honest workspace.
            </p>
          </div>
        </div>

        <div className="relative mt-8 hidden flex-col gap-6 lg:flex">
          <ul className="grid grid-cols-1 gap-0 border-t-2 border-b-2 border-bg">
            {STAT_ROWS.map((row, index) => {
              const Icon = row.icon;
              return (
                <li
                  key={row.index}
                  className={
                    index < STAT_ROWS.length - 1
                      ? "flex items-start gap-3 border-b-2 border-bg py-3.5"
                      : "flex items-start gap-3 py-3.5"
                  }
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex size-8 shrink-0 items-center justify-center border-2 border-ink bg-accent font-mono text-[11px] font-bold text-accent-ink"
                  >
                    {row.index}
                  </span>
                  <span className="flex-1 font-mono text-[12px] font-bold uppercase leading-relaxed tracking-[0.06em] text-bg">
                    {row.label}
                  </span>
                  <Icon size={18} strokeWidth={2.5} aria-hidden="true" className="mt-1 shrink-0 text-bg" />
                </li>
              );
            })}
          </ul>

          <figure className="border-2 border-bg bg-bg p-4 text-fg shadow-brutal-md">
            <blockquote className="text-sm font-bold leading-relaxed text-fg">
              “Our clinicians finally review AI drafts in one calm queue instead of six email threads. The audit trail
              alone paid for the rollout.”
            </blockquote>
            <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink-subtle pt-2.5">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-fg">
                {kestrel?.contactName ?? "Dr. Elena Voss"} · {kestrel?.name ?? "Kestrel Health"}
              </span>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">
                Fictional demo testimonial
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      <div className="relative flex min-h-full flex-col">
        <div className="flex items-center justify-end gap-2 px-4 pt-4 sm:px-6 sm:pt-6">
          <ThemeToggle />
        </div>
        <main id="main-content" className="flex flex-1 items-start justify-center px-4 pb-10 pt-4 sm:px-8 sm:pb-12 lg:items-center lg:px-10 lg:pt-2">
          <div className="w-full max-w-[460px]">{children}</div>
        </main>
        <p className="px-4 pb-5 text-center font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-soft sm:px-6">
          Local demo · zero network requests · no real credentials
        </p>
      </div>
    </div>
  );
}
