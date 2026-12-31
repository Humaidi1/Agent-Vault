"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Coins,
  FilePlus2,
  FolderPlus,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Progress } from "@/components/ui/Progress";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { SpendRevenueChart } from "@/components/charts/SpendRevenueChart";
import { referenceData } from "@/data/seed";
import {
  getClient,
  getMember,
  getMonthlyUsage,
  getOverviewMetrics,
  getProjectSpend,
} from "@/data/selectors";
import { useAppState } from "@/providers/AppStateProvider";
import { daysSince, formatDate, formatNumber, formatPercent, formatSignedPercent, formatUsd, humanize } from "@/lib/format";
import {
  CLIENT_TONE,
  DELIVERABLE_STATUS_PROGRESS,
  progressToneForPercent,
  waitingLabel,
} from "@/lib/status";
import { cn } from "@/lib/cn";

function DeltaChip({ label, positive = true }: { label: string; positive?: boolean }) {
  // The arrow follows the number; the fill color says whether that is good news.
  const DirectionIcon = label.startsWith("-") ? TrendingDown : TrendingUp;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 border-2 border-ink px-1.5 py-0.5 font-mono text-[11px] font-bold leading-none text-accent-ink",
        positive ? "bg-emerald" : "bg-coral",
      )}
    >
      <DirectionIcon size={12} strokeWidth={2.5} aria-hidden="true" />
      {label}
    </span>
  );
}

function KpiCard({
  label,
  value,
  icon: Icon,
  delta,
  context,
  href,
  linkLabel,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  delta?: { label: string; positive: boolean };
  context: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <Card className="flex flex-col gap-4" padded>
      <div className="flex items-start justify-between gap-2">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{label}</p>
        <span className="flex size-10 shrink-0 items-center justify-center border-2 border-ink bg-accent text-accent-ink shadow-brutal-sm">
          <Icon size={18} strokeWidth={2.5} aria-hidden="true" />
        </span>
      </div>
      <div>
        <p className="font-mono text-3xl font-bold leading-none tracking-tight text-fg sm:text-[2rem]">{value}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {delta ? <DeltaChip label={delta.label} positive={delta.positive} /> : null}
          <p className="text-xs leading-relaxed text-soft">{context}</p>
        </div>
      </div>
      {href && linkLabel ? (
        <Link
          href={href}
          className="inline-flex w-fit items-center gap-1.5 border-b-2 border-ink pb-0.5 font-mono text-xs font-bold uppercase tracking-wide text-fg hover:bg-accent hover:text-accent-ink"
        >
          {linkLabel}
          <ArrowUpRight size={14} strokeWidth={2.5} aria-hidden="true" />
        </Link>
      ) : null}
    </Card>
  );
}

export function OverviewScreen() {
  const { state } = useAppState();
  const events = referenceData.usageEvents;
  const metrics = getOverviewMetrics(state, events);
  const monthly = getMonthlyUsage(events);

  const activeDeliverables = state.projects
    .filter((project) => project.status !== "delivered")
    .flatMap((project) =>
      project.deliverables
        .filter((deliverable) => deliverable.status !== "delivered")
        .map((deliverable) => ({ project, deliverable })),
    )
    .sort((a, b) => a.deliverable.dueDate.localeCompare(b.deliverable.dueDate))
    .slice(0, 4);

  const pendingApprovals = state.approvals
    .filter((approval) => approval.status === "pending")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const quickActions: Array<{ href: string; label: string; description: string; icon: LucideIcon }> = [
    {
      href: "/invoices?new=1",
      label: "New invoice",
      description: "Draft a milestone invoice with line items.",
      icon: FilePlus2,
    },
    {
      href: "/projects?new=1",
      label: "New project",
      description: "Scope a new client engagement in the board.",
      icon: FolderPlus,
    },
    {
      href: "/team?invite=1",
      label: "Invite teammate",
      description: "Add an agency seat or client viewer (simulated).",
      icon: UserPlus,
    },
    {
      href: "/usage#ledger",
      label: "Export usage",
      description: "Filter December runs and download CSV.",
      icon: Coins,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Workspace · /"
        title="Overview"
        description={
          <>
            December 2026 at <strong className="font-bold text-fg">{state.brandName}</strong>. Revenue, token spend,
            live deliverables and client decisions in one command view.
          </>
        }
        actions={
          <>
            <LinkButton href="/approvals" variant="secondary" size="md">
              Approvals
              <span className="inline-flex min-w-5 items-center justify-center border-2 border-ink bg-amber px-1 py-0.5 font-mono text-[10px] leading-none text-accent-ink">
                {metrics.pendingApprovals}
              </span>
            </LinkButton>
            <LinkButton href="/invoices?new=1" variant="primary" size="md">
              <FilePlus2 size={16} strokeWidth={2.5} aria-hidden="true" />
              New invoice
            </LinkButton>
          </>
        }
      />

      <section aria-label="Key performance indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Billed revenue · Dec"
          value={formatUsd(metrics.billedThisMonthUsd)}
          icon={Wallet}
          delta={{ label: `${formatSignedPercent(metrics.revenueDeltaPct)} vs Nov`, positive: metrics.revenueDeltaPct >= 0 }}
          context={`December billings across ${referenceData.clients.length} client orgs`}
          href="/invoices"
          linkLabel="Open invoices"
        />
        <KpiCard
          label="Token spend · Dec"
          value={formatUsd(metrics.spendThisMonthUsd, 2)}
          icon={Coins}
          delta={{ label: `${formatSignedPercent(metrics.spendDeltaPct)} vs Nov`, positive: metrics.spendDeltaPct <= 0 }}
          context={`${formatNumber(metrics.monthRuns)} runs · ${formatNumber(metrics.tokensThisMonth)} tokens`}
          href="/usage"
          linkLabel="Inspect usage"
        />
        <KpiCard
          label="Gross margin · Dec"
          value={formatPercent(metrics.marginPct)}
          icon={TrendingUp}
          delta={{
            label: `${metrics.marginDeltaPts >= 0 ? "+" : ""}${metrics.marginDeltaPts.toFixed(1)} pts vs Nov`,
            positive: metrics.marginDeltaPts >= 0,
          }}
          context={`Billed minus token spend · Nov was ${formatPercent(metrics.marginPreviousPct)}`}
        />
        <KpiCard
          label="Pending approvals"
          value={String(metrics.pendingApprovals).padStart(2, "0")}
          icon={CheckCircle2}
          context={`${metrics.activeProjects} of ${metrics.totalProjects} projects still active`}
          href="/approvals"
          linkLabel="Review queue"
        />
      </section>

      <Card>
        <CardHeader
          title="Token spend vs billed revenue"
          description="Jul–Dec 2026 · the same monthly selector powers Usage and CSV exports."
          action={
            <LinkButton href="/usage" variant="secondary" size="sm">
              Usage ledger
              <ArrowUpRight size={14} strokeWidth={2.5} aria-hidden="true" />
            </LinkButton>
          }
        />
        <div className="mt-5">
          <SpendRevenueChart data={monthly} height={300} />
        </div>
      </Card>

      <section aria-labelledby="active-milestones-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="active-milestones-heading" className="font-display text-xl font-black uppercase tracking-tight text-fg sm:text-2xl">
              Active milestone strip
            </h2>
            <p className="mt-1 text-sm text-sub">Next deliverables due across active client projects.</p>
          </div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 border-b-2 border-ink pb-0.5 font-mono text-xs font-bold uppercase tracking-wide text-fg hover:bg-accent hover:text-accent-ink"
          >
            All projects
            <ArrowRight size={14} strokeWidth={2.5} aria-hidden="true" />
          </Link>
        </div>

        {activeDeliverables.length === 0 ? (
          <EmptyState
            title="No active milestones"
            description="Every deliverable is marked delivered. Open Projects to scope the next milestone."
            icon={CheckCircle2}
            action={
              <LinkButton href="/projects" variant="secondary" size="sm">
                Open Projects
              </LinkButton>
            }
          />
        ) : (
          <ul className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-3">
            {activeDeliverables.map(({ project, deliverable }) => {
              const client = getClient(project.clientId);
              const owner = getMember(deliverable.ownerId, state.members);
              const projectSpend = getProjectSpend(project);
              const budgetPct = project.tokenBudgetUsd > 0 ? (projectSpend / project.tokenBudgetUsd) * 100 : 0;
              return (
                <li key={deliverable.id} className="w-full shrink-0 snap-start sm:w-[320px]">
                  <Link
                    href={`/projects?project=${project.id}`}
                    className="flex h-full flex-col gap-3 border-2 border-ink bg-surface p-4 text-fg shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={client ? CLIENT_TONE[client.accent] : "neutral"}>{client?.name ?? "Client"}</Badge>
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-soft">
                        {humanize(deliverable.status)}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-base font-bold leading-snug text-fg">{deliverable.title}</h3>
                      <p className="mt-1 text-xs text-soft">{project.name}</p>
                    </div>
                    <div>
                      <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-soft">
                        <span>Deliverable progress</span>
                        <span className="font-bold text-fg">{DELIVERABLE_STATUS_PROGRESS[deliverable.status]}%</span>
                      </div>
                      <Progress
                        value={DELIVERABLE_STATUS_PROGRESS[deliverable.status]}
                        label={`${deliverable.title} status progress`}
                        tone={progressToneForPercent(DELIVERABLE_STATUS_PROGRESS[deliverable.status])}
                        size="sm"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-soft">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={13} strokeWidth={2.5} aria-hidden="true" />
                        Due {formatDate(deliverable.dueDate)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-fg">
                        <Avatar name={owner?.name ?? "Unassigned"} size="sm" tone="muted" />
                        <span className="max-w-24 truncate">{owner?.name.split(" ")[0] ?? "Unassigned"}</span>
                      </span>
                    </div>
                    <div className="border-t-2 border-ink-subtle pt-2.5">
                      <div className="flex items-center justify-between font-mono text-[11px] text-soft">
                        <span>Project token budget</span>
                        <span className="font-bold text-fg">{formatPercent(budgetPct, 0)}</span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-sub">
                        {formatUsd(projectSpend)} of {formatUsd(project.tokenBudgetUsd)}
                      </p>
                      <Progress
                        value={budgetPct}
                        label={`${project.name} token budget used`}
                        tone={progressToneForPercent(budgetPct)}
                        size="sm"
                        className="mt-1.5"
                      />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="flex flex-col">
          <CardHeader
            title="Pending client approvals"
            description="Artifacts waiting on a decision from client reviewers."
            action={
              <LinkButton href="/approvals" variant="secondary" size="sm">
                Open queue
              </LinkButton>
            }
          />
          <div className="mt-4 flex-1">
            {pendingApprovals.length === 0 ? (
              <EmptyState
                title="Queue is clear"
                description="No artifacts are waiting on a client decision right now."
                icon={CheckCircle2}
              />
            ) : (
              <ul className="flex flex-col divide-y-2 divide-ink-subtle border-2 border-ink">
                {pendingApprovals.slice(0, 3).map((approval) => {
                  const client = getClient(approval.clientId);
                  const days = daysSince(approval.submittedAt);
                  return (
                    <li key={approval.id}>
                      <Link
                        href={`/approvals?artifact=${approval.id}`}
                        className="flex flex-wrap items-center justify-between gap-3 p-3.5 hover:bg-muted sm:flex-nowrap"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone={client ? CLIENT_TONE[client.accent] : "neutral"}>{client?.name ?? "Client"}</Badge>
                            <Badge tone="outline">{approval.version}</Badge>
                            <span className="font-mono text-[11px] text-soft">{waitingLabel(approval.submittedAt, days)}</span>
                          </div>
                          <p className="mt-2 text-sm font-bold leading-snug text-fg">{approval.artifactTitle}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-soft">Due {formatDate(approval.dueDate)}</p>
                        </div>
                        <span className="inline-flex h-10 shrink-0 items-center gap-1.5 border-2 border-ink bg-accent px-3 font-mono text-xs font-bold uppercase tracking-wide text-accent-ink shadow-brutal-sm">
                          Review
                          <ArrowRight size={14} strokeWidth={2.5} aria-hidden="true" />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>

        <Card className="flex flex-col">
          <CardHeader
            title="Quick actions"
            description="Every shortcut lands on a working flow in this browser-only demo."
          />
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <li key={action.href}>
                  <Link
                    href={action.href}
                    className="flex h-full flex-col gap-2 border-2 border-ink bg-bg p-4 text-fg shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
                  >
                    <span className="flex size-10 items-center justify-center border-2 border-ink bg-accent text-accent-ink">
                      <Icon size={18} strokeWidth={2.5} aria-hidden="true" />
                    </span>
                    <span className="flex items-center gap-1.5 text-sm font-bold text-fg">
                      {action.label}
                      <ArrowUpRight size={14} strokeWidth={2.5} aria-hidden="true" />
                    </span>
                    <span className="text-xs leading-relaxed text-sub">{action.description}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </>
  );
}
