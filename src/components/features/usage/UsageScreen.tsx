"use client";

import { useMemo, useState } from "react";
import { Coins, Database, Download, Gauge, Play, Search, X, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Progress } from "@/components/ui/Progress";
import { Select } from "@/components/ui/Select";
import { TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { CacheSplitChart } from "@/components/charts/CacheSplitChart";
import { ModelCostChart } from "@/components/charts/ModelCostChart";
import { useAppState } from "@/providers/AppStateProvider";
import { referenceData } from "@/data/seed";
import {
  filterUsage,
  getCacheStats,
  getClientName,
  getModelBreakdown,
  getQuotaStats,
  getUsageModels,
} from "@/data/selectors";
import { buildCsv, type CsvColumn } from "@/lib/csv";
import { downloadTextFile } from "@/lib/download";
import { DEMO_NOW, formatDate, formatDateTime, formatNumber, formatPercent, formatUsd } from "@/lib/format";
import { USAGE_STATUS_LABEL, USAGE_STATUS_TONE } from "@/lib/status";
import type { UsageEvent, UsageStatus } from "@/types";

function UsageKpi({
  icon: Icon,
  label,
  value,
  context,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  context: string;
}) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{label}</p>
        <span className="flex size-10 shrink-0 items-center justify-center border-2 border-ink bg-accent text-accent-ink shadow-brutal-sm">
          <Icon size={18} strokeWidth={2.5} aria-hidden="true" />
        </span>
      </div>
      <div>
        <p className="font-mono text-2xl font-bold leading-none tracking-tight text-fg sm:text-3xl xl:text-4xl">{value}</p>
        <p className="mt-2 text-xs leading-relaxed text-soft">{context}</p>
      </div>
    </Card>
  );
}

const CSV_COLUMNS: Array<CsvColumn<UsageEvent>> = [
  { header: "run_id", value: (event) => event.id, textual: true },
  { header: "timestamp_utc", value: (event) => event.timestamp, textual: true },
  { header: "client", value: (event) => getClientName(event.clientId), textual: true },
  { header: "project", value: (event) => event.projectId, textual: true },
  { header: "model", value: (event) => event.model, textual: true },
  { header: "input_tokens", value: (event) => event.inputTokens },
  { header: "cached_input_tokens", value: (event) => event.cachedInputTokens },
  { header: "uncached_input_tokens", value: (event) => event.uncachedInputTokens },
  { header: "output_tokens", value: (event) => event.outputTokens },
  { header: "cost_usd", value: (event) => event.costUsd },
  { header: "latency_ms", value: (event) => event.latencyMs },
  { header: "status", value: (event) => event.status, textual: true },
];

export function UsageScreen() {
  const { state, toast } = useAppState();
  const events = referenceData.usageEvents;

  const [query, setQuery] = useState("");
  const [clientFilter, setClientFilter] = useState("all");
  const [modelFilter, setModelFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<UsageStatus | "all">("all");
  const [lastExport, setLastExport] = useState<{ count: number; filename: string } | null>(null);

  const projectNames = useMemo(
    () => Object.fromEntries(state.projects.map((project) => [project.id, project.name])),
    [state.projects],
  );
  const models = useMemo(() => getUsageModels(events), [events]);

  const filtered = useMemo(
    () =>
      filterUsage(events, {
        clientId: clientFilter,
        model: modelFilter,
        status: statusFilter,
        query,
        projectNames,
      }),
    [events, clientFilter, modelFilter, statusFilter, query, projectNames],
  );

  const totalSpend = filtered.reduce((sum, event) => sum + event.costUsd, 0);
  const cacheStats = getCacheStats(filtered);
  const avgCost = filtered.length > 0 ? totalSpend / filtered.length : 0;
  const modelRows = getModelBreakdown(filtered);
  const quota = getQuotaStats(events);

  const filtersActive = query.trim() !== "" || clientFilter !== "all" || modelFilter !== "all" || statusFilter !== "all";
  const clearFilters = () => {
    setQuery("");
    setClientFilter("all");
    setModelFilter("all");
    setStatusFilter("all");
  };

  const exportCsv = () => {
    if (filtered.length === 0) return;
    const filename = `agentvault-usage-${DEMO_NOW.slice(0, 10)}.csv`;
    const csv = buildCsv(filtered, CSV_COLUMNS);
    downloadTextFile(filename, csv, "text/csv");
    setLastExport({ count: filtered.length, filename });
    toast({
      title: "CSV exported",
      description: `${filtered.length} filtered runs written to ${filename}.`,
      tone: "success",
    });
  };

  const quotaTone = quota.percentUsed > 95 ? "coral" : quota.percentUsed > 80 ? "amber" : "accent";

  return (
    <>
      <PageHeader
        eyebrow="Usage & Billing · /usage"
        title="AI agent usage"
        description="Every token run across Jul–Dec 2026 from the seeded workspace. KPIs, charts, quota meter and CSV export all resolve from the same usage events."
      />

      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-soft">
              December 2026 token quota
            </p>
            <p className="mt-1 font-display text-2xl font-black uppercase tracking-tight text-fg">
              {formatPercent(quota.percentUsed)} used
            </p>
          </div>
          <p className="font-mono text-xs text-sub">
            Resets {formatDate(quota.resetsOn)} · {formatNumber(quota.quotaTokens)} tokens/mo
          </p>
        </div>
        <Progress value={quota.percentUsed} label="December 2026 token quota used" tone={quotaTone} size="lg" />
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-soft">
          <span>
            {formatNumber(quota.usedTokens)} of {formatNumber(quota.quotaTokens)} monthly tokens consumed across{" "}
            {quota.runs} December runs
          </span>
          <span>{formatNumber(quota.remainingTokens)} tokens remaining · resets {formatDate(quota.resetsOn)}</span>
        </div>
      </Card>

      <section aria-label="Usage key performance indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <UsageKpi
          icon={Coins}
          label="Total token spend"
          value={formatUsd(totalSpend, 2)}
          context={`For ${filtered.length} of ${events.length} seeded runs`}
        />
        <UsageKpi
          icon={Play}
          label="Total runs"
          value={formatNumber(filtered.length)}
          context={`${formatNumber(cacheStats.totalTokens)} tokens across input + output`}
        />
        <UsageKpi
          icon={Database}
          label="Cache hit ratio"
          value={formatPercent(cacheStats.hitRatioPct)}
          context={`${formatNumber(cacheStats.cachedInputTokens)} cached of ${formatNumber(cacheStats.inputTokens)} input tokens`}
        />
        <UsageKpi
          icon={Gauge}
          label="Avg cost per run"
          value={formatUsd(avgCost, 3)}
          context={`${formatNumber(cacheStats.outputTokens)} output tokens produced`}
        />
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader
            title="Model cost breakdown"
            description="Horizontal bars show token spend by model for the current ledger filter."
          />
          <div className="mt-5">
            {filtered.length === 0 ? (
              <EmptyState title="No model spend" description="No runs match the current filters." icon={Gauge} />
            ) : (
              <ModelCostChart rows={modelRows} height={300} />
            )}
          </div>
        </Card>
        <Card className="min-w-0">
          <CardHeader
            title="Cached vs uncached input"
            description="Two-tone meter of cached prompt tokens against uncached input, with the hit-ratio formula called out."
          />
          <div className="mt-5">
            <CacheSplitChart stats={cacheStats} height={300} />
          </div>
        </Card>
      </div>

      <section id="ledger" aria-labelledby="ledger-heading" className="flex scroll-mt-24 flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="ledger-heading" className="font-display text-xl font-black uppercase tracking-tight text-fg sm:text-2xl">
              Run ledger
            </h2>
            <p className="mt-1 text-sm text-sub">Search run IDs, projects or models, then export exactly the rows on screen.</p>
          </div>
          <p role="status" aria-live="polite" className="font-mono text-xs font-bold uppercase tracking-wide text-sub">
            Showing {filtered.length} of {events.length} runs
          </p>
        </div>

        <Card className="flex flex-col gap-4">
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
            <Input
              id="usage-search"
              label="Search runs"
              type="search"
              value={query}
              placeholder="Run ID, project or model…"
              onChange={(event) => setQuery(event.target.value)}
            />
            <Select
              id="usage-client"
              label="Client"
              value={clientFilter}
              onChange={(event) => setClientFilter(event.target.value)}
            >
              <option value="all">All clients</option>
              {referenceData.clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </Select>
            <Select
              id="usage-model"
              label="Model"
              value={modelFilter}
              onChange={(event) => setModelFilter(event.target.value)}
            >
              <option value="all">All models</option>
              {models.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </Select>
            <Select
              id="usage-status"
              label="Status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as UsageStatus | "all")}
            >
              <option value="all">All statuses</option>
              <option value="success">Success</option>
              <option value="error">Error</option>
              <option value="timeout">Timeout</option>
            </Select>
            <Button
              variant="primary"
              onClick={exportCsv}
              disabled={filtered.length === 0}
              leftIcon={<Download size={16} strokeWidth={2.5} aria-hidden="true" />}
              aria-label={`Export ${filtered.length} filtered runs as CSV`}
            >
              Export CSV ({filtered.length})
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {filtersActive ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                  leftIcon={<X size={14} strokeWidth={2.5} aria-hidden="true" />}
                >
                  Clear filters
                </Button>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-soft">
                  <Search size={13} strokeWidth={2.5} aria-hidden="true" />
                  All seeded runs visible
                </span>
              )}
            </div>
            {lastExport ? (
              <p className="font-mono text-[11px] font-bold text-sub" role="status">
                Exported {lastExport.count} rows → {lastExport.filename}
              </p>
            ) : null}
          </div>
        </Card>

        {filtered.length === 0 ? (
          <EmptyState
            title="No runs match these filters"
            description="Try a different client, model, status or search term. Clearing filters restores all 48 seeded runs."
            icon={Search}
            action={
              <Button variant="primary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            <TableWrap
              label="Usage run ledger"
              scrollClassName="max-h-[600px] overflow-auto"
              tableClassName="min-w-[1080px]"
            >
              <THead>
                <tr>
                  <TH>Run ID</TH>
                  <TH>Timestamp (UTC)</TH>
                  <TH>Client / Project</TH>
                  <TH>Model</TH>
                  <TH align="right">Input tokens</TH>
                  <TH align="right">Output tokens</TH>
                  <TH align="right">Cost USD</TH>
                  <TH align="right">Latency</TH>
                  <TH>Status</TH>
                </tr>
              </THead>
              <TBody>
                {filtered.map((event) => (
                  <TR key={event.id}>
                    <TD className="whitespace-nowrap">
                      <span className="font-mono text-xs font-bold text-fg">{event.id}</span>
                    </TD>
                    <TD className="whitespace-nowrap">
                      <span className="font-mono text-[11px] text-sub">{formatDateTime(event.timestamp)}</span>
                    </TD>
                    <TD>
                      <p className="text-xs font-bold text-fg">{getClientName(event.clientId)}</p>
                      <p className="mt-0.5 text-[11px] text-soft">{projectNames[event.projectId] ?? event.projectId}</p>
                    </TD>
                    <TD className="whitespace-nowrap">
                      <span className="text-xs font-bold text-fg">{event.model}</span>
                    </TD>
                    <TD align="right">
                      <p className="font-mono text-xs font-bold text-fg">{formatNumber(event.inputTokens)}</p>
                      <p className="mt-0.5 font-mono text-[10px] leading-snug text-soft">
                        {formatNumber(event.cachedInputTokens)} cached · {formatNumber(event.uncachedInputTokens)} uncached
                      </p>
                    </TD>
                    <TD align="right">
                      <span className="font-mono text-xs font-bold text-fg">{formatNumber(event.outputTokens)}</span>
                    </TD>
                    <TD align="right">
                      <span className="font-mono text-xs font-bold text-fg">{formatUsd(event.costUsd, 2)}</span>
                    </TD>
                    <TD align="right">
                      <span className="font-mono text-xs text-fg">{formatNumber(event.latencyMs)} ms</span>
                    </TD>
                    <TD>
                      <Badge tone={USAGE_STATUS_TONE[event.status]}>{USAGE_STATUS_LABEL[event.status]}</Badge>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </TableWrap>
            <p className="font-mono text-[11px] text-soft">
              Ledger scrolls inside its bordered wrapper with a sticky header. Uncached input always equals input minus
              cached tokens.
            </p>
          </>
        )}
      </section>
    </>
  );
}
