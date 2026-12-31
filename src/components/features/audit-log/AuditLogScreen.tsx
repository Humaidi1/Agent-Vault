"use client";

import { Fragment, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronRight,
  Filter,
  History,
  Search,
  Send,
  Webhook,
  X,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Avatar, type AvatarTone } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CodeCopyBox } from "@/components/ui/CodeCopyBox";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { useAppState } from "@/providers/AppStateProvider";
import { formatDateTime, formatNumber, humanize } from "@/lib/format";
import { cn } from "@/lib/cn";
import { AUDIT_CATEGORY_TONE } from "@/lib/status";
import type { ActorType, AuditCategory, AuditEvent, AuditActor, WebhookDelivery } from "@/types";

type TabId = "activity" | "webhooks";
type ResultFilter = "all" | "success" | "failed";

const CATEGORY_OPTIONS: Array<AuditCategory | "all"> = [
  "all",
  "approval",
  "billing",
  "security",
  "project",
  "integration",
  "settings",
  "team",
];

const ACTOR_CHIPS = [
  "Maya Okafor",
  "Jonas Lindqvist",
  "Priya Raman",
  "Theo Alvarez",
  "Dr. Elena Voss",
  "Marcus Bell",
  "Camila Reyes",
  "AgentVault",
];

const ACTOR_TONE: Record<ActorType, AvatarTone> = {
  agency: "lime",
  client: "cyan",
  system: "amber",
};

function isSuccessCode(code: number): boolean {
  return code >= 200 && code < 300;
}

function deliveryStatusTone(code: number): "emerald" | "amber" | "coral" {
  if (code >= 200 && code < 300) return "emerald";
  if (code === 429) return "amber";
  return "coral";
}

function prettyJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

function mockHeaders(event: WebhookDelivery): Record<string, string> {
  return {
    "content-type": "application/json",
    "user-agent": "AgentVault-Webhook/1.0 (mock)",
    "x-agentvault-event": event.event,
    "x-agentvault-delivery": event.id,
    "x-agentvault-workspace": "ws_northbeam",
  };
}

function StatPill({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <span className="inline-flex items-center gap-2 border-2 border-ink bg-surface px-2.5 py-1.5 shadow-brutal-sm">
      <Icon size={15} strokeWidth={2.5} aria-hidden="true" className="text-fg" />
      <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">{label}</span>
      <span className="font-mono text-xs font-bold text-fg">{value}</span>
    </span>
  );
}

export function AuditLogScreen() {
  const { state } = useAppState();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const [tab, setTab] = useState<TabId>(tabParam === "webhooks" ? "webhooks" : "activity");
  const [query, setQuery] = useState("");
  const [actorFilter, setActorFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState<AuditCategory | "all">("all");
  const [resultFilter, setResultFilter] = useState<ResultFilter>("all");
  const [integrationFilter, setIntegrationFilter] = useState("all");
  const [selection, setSelection] = useState<{ kind: "audit" | "delivery"; id: string } | null>(null);

  const changeTab = (next: string) => {
    const id = next === "webhooks" ? "webhooks" : "activity";
    setTab(id);
    router.replace(id === "webhooks" ? "/audit-log?tab=webhooks" : "/audit-log", { scroll: false });
  };

  const events = state.auditEvents;
  const deliveries = state.webhookDeliveries;

  const filteredEvents = useMemo(() => {
    const search = query.trim().toLowerCase();
    return events
      .filter((event) => {
        if (actorFilter !== "all" && event.actor.name !== actorFilter) return false;
        if (categoryFilter !== "all" && event.category !== categoryFilter) return false;
        if (search) {
          const haystack = `${event.actor.name} ${event.action} ${event.target} ${event.summary}`.toLowerCase();
          if (!haystack.includes(search)) return false;
        }
        return true;
      })
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.id.localeCompare(a.id));
  }, [events, query, actorFilter, categoryFilter]);

  const filteredDeliveries = useMemo(() => {
    return deliveries
      .filter((delivery) => {
        if (resultFilter === "success" && !isSuccessCode(delivery.statusCode)) return false;
        if (resultFilter === "failed" && isSuccessCode(delivery.statusCode)) return false;
        if (integrationFilter !== "all" && delivery.integrationId !== integrationFilter) return false;
        return true;
      })
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.id.localeCompare(a.id));
  }, [deliveries, resultFilter, integrationFilter]);

  const integrationNames = useMemo(
    () => Object.fromEntries(state.integrations.map((integration) => [integration.id, integration.name])),
    [state.integrations],
  );

  const actorsPresent = useMemo(() => {
    const names = new Set<string>(ACTOR_CHIPS);
    events.forEach((event) => names.add(event.actor.name));
    return Array.from(names);
  }, [events]);

  const activityFiltersActive = query.trim() !== "" || actorFilter !== "all" || categoryFilter !== "all";
  const clearActivityFilters = () => {
    setQuery("");
    setActorFilter("all");
    setCategoryFilter("all");
  };

  const deliveryFiltersActive = resultFilter !== "all" || integrationFilter !== "all";
  const clearDeliveryFilters = () => {
    setResultFilter("all");
    setIntegrationFilter("all");
  };

  const selectedEvent =
    selection?.kind === "audit" ? events.find((event) => event.id === selection.id) ?? null : null;
  const selectedDelivery =
    selection?.kind === "delivery" ? deliveries.find((delivery) => delivery.id === selection.id) ?? null : null;

  const failedDeliveries = deliveries.filter((delivery) => !isSuccessCode(delivery.statusCode)).length;

  return (
    <>
      <PageHeader
        eyebrow="Admin · /audit-log"
        title="Audit log & webhook deliveries"
        description="Every decision, invoice change, key action, integration toggle and settings save lands here with a structured payload. Deliveries show the simulated webhook history recorded in this browser."
        actions={
          <div className="flex flex-wrap gap-2">
            <StatPill icon={History} label="Events" value={formatNumber(events.length)} />
            <StatPill icon={Webhook} label="Deliveries" value={formatNumber(deliveries.length)} />
          </div>
        }
      />

      <Tabs
        items={[
          { id: "activity", label: "Activity", count: events.length },
          { id: "webhooks", label: "Webhook Deliveries", count: deliveries.length },
        ]}
        value={tab}
        onChange={changeTab}
        ariaLabel="Audit log views"
      >
        {tab === "activity" ? (
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-4">
              <Input
                id="audit-search"
                label="Search activity"
                type="search"
                value={query}
                placeholder="Search actor, action, target or summary…"
                onChange={(event) => setQuery(event.target.value)}
              />
              <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_240px]">
                <div className="flex flex-col gap-2">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-fg">Actor</p>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Filter activity by actor">
                    <button
                      type="button"
                      aria-pressed={actorFilter === "all"}
                      onClick={() => setActorFilter("all")}
                      className={cn(
                        "inline-flex h-9 items-center border-2 border-ink px-2.5 font-mono text-[11px] font-bold uppercase tracking-wide shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
                        actorFilter === "all" ? "bg-accent text-accent-ink" : "bg-surface text-fg",
                      )}
                    >
                      All actors
                    </button>
                    {actorsPresent.map((name) => {
                      const active = actorFilter === name;
                      return (
                        <button
                          key={name}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setActorFilter(name)}
                          className={cn(
                            "inline-flex h-9 items-center border-2 border-ink px-2.5 font-mono text-[11px] font-bold uppercase tracking-wide shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
                            active ? "bg-accent text-accent-ink" : "bg-surface text-fg",
                          )}
                        >
                          {name}
                          {name === "Maya Okafor" ? " · You" : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <Select
                  id="audit-category"
                  label="Category"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value as AuditCategory | "all")}
                >
                  {CATEGORY_OPTIONS.map((category) => (
                    <option key={category} value={category}>
                      {category === "all" ? "All categories" : humanize(category)}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink-subtle pt-3">
                <p
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wide text-sub"
                >
                  <Filter size={13} strokeWidth={2.5} aria-hidden="true" />
                  Showing {filteredEvents.length} of {events.length} events · newest first
                </p>
                {activityFiltersActive ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearActivityFilters}
                    leftIcon={<X size={14} strokeWidth={2.5} aria-hidden="true" />}
                  >
                    Clear filters
                  </Button>
                ) : null}
              </div>
            </Card>

            {filteredEvents.length === 0 ? (
              <EmptyState
                title="No audit events match"
                description="No events match this search, actor and category combination. Clear the filters to see the full trail."
                icon={Search}
                action={
                  <Button variant="primary" onClick={clearActivityFilters}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <ol aria-label="Audit events timeline" className="flex flex-col gap-2.5">
                {filteredEvents.map((event) => (
                  <li key={event.id}>
                    <button
                      type="button"
                      onClick={() => setSelection({ kind: "audit", id: event.id })}
                      className="flex w-full flex-col gap-2.5 border-2 border-ink bg-surface p-3.5 text-left shadow-brutal-sm hover:bg-muted active:translate-x-[3px] active:translate-y-[3px] active:shadow-none sm:flex-row sm:items-center sm:gap-4"
                      aria-label={`Inspect ${event.action} event from ${event.actor.name}`}
                    >
                      <time
                        dateTime={event.timestamp}
                        className="shrink-0 whitespace-nowrap font-mono text-[11px] font-bold text-sub sm:w-48"
                      >
                        {formatDateTime(event.timestamp)}
                      </time>
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1.5 border-2 border-ink bg-bg px-1.5 py-0.5">
                            <Avatar
                              name={event.actor.name}
                              size="sm"
                              tone={ACTOR_TONE[event.actor.type]}
                              className="size-6 text-[9px] shadow-none"
                            />
                            <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-fg">
                              {event.actor.name}
                              {event.actor.name === "Maya Okafor" ? " · You" : ""}
                            </span>
                          </span>
                          <Badge tone={AUDIT_CATEGORY_TONE[event.category]}>{event.action}</Badge>
                        </div>
                        <p className="text-sm font-bold leading-snug text-fg">{event.summary}</p>
                        <p className="font-mono text-[11px] text-soft">
                          target <span className="text-fg">{event.target}</span> · {event.category} · {event.id}
                        </p>
                      </div>
                      <ChevronRight size={18} strokeWidth={2.5} aria-hidden="true" className="shrink-0 text-fg" />
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-4">
              <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_280px]">
                <div className="flex flex-col gap-2">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-fg">Delivery result</p>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Filter deliveries by result">
                    {(
                      [
                        { id: "all", label: "All deliveries" },
                        { id: "success", label: "Delivered 2xx" },
                        { id: "failed", label: "Failed 4xx / 5xx" },
                      ] as Array<{ id: ResultFilter; label: string }>
                    ).map((entry) => {
                      const active = resultFilter === entry.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setResultFilter(entry.id)}
                          className={cn(
                            "inline-flex h-10 items-center border-2 border-ink px-3 font-mono text-[11px] font-bold uppercase tracking-wide shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
                            active ? "bg-accent text-accent-ink" : "bg-surface text-fg",
                          )}
                        >
                          {entry.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <Select
                  id="audit-integration"
                  label="Integration"
                  value={integrationFilter}
                  onChange={(event) => setIntegrationFilter(event.target.value)}
                >
                  <option value="all">All integrations</option>
                  {state.integrations.map((integration) => (
                    <option key={integration.id} value={integration.id}>
                      {integration.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink-subtle pt-3">
                <p
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wide text-sub"
                >
                  <Send size={13} strokeWidth={2.5} aria-hidden="true" />
                  Showing {filteredDeliveries.length} of {deliveries.length} deliveries · {failedDeliveries} failed
                </p>
                {deliveryFiltersActive ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearDeliveryFilters}
                    leftIcon={<X size={14} strokeWidth={2.5} aria-hidden="true" />}
                  >
                    Clear filters
                  </Button>
                ) : null}
              </div>
            </Card>

            {filteredDeliveries.length === 0 ? (
              <EmptyState
                title="No deliveries match"
                description="No webhook deliveries match this result and integration filter. Send a test payload from Integrations or clear the filters."
                icon={Webhook}
                action={
                  <Button variant="primary" onClick={clearDeliveryFilters}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <TableWrap label="Webhook deliveries" tableClassName="min-w-[1080px]">
                <THead>
                  <tr>
                    <TH>Delivery ID</TH>
                    <TH>Event</TH>
                    <TH>Endpoint label</TH>
                    <TH>Integration</TH>
                    <TH align="center">Status</TH>
                    <TH align="right">Attempt</TH>
                    <TH align="right">Duration</TH>
                    <TH>Timestamp</TH>
                    <TH align="right">Inspect</TH>
                  </tr>
                </THead>
                <TBody>
                  {filteredDeliveries.map((delivery) => {
                    const failed = !isSuccessCode(delivery.statusCode);
                    return (
                      <Fragment key={delivery.id}>
                        <TR
                          onClick={() => setSelection({ kind: "delivery", id: delivery.id })}
                          className="cursor-pointer"
                        >
                          <TD>
                            <span className="font-mono text-xs font-bold text-fg">{delivery.id}</span>
                          </TD>
                          <TD>
                            <span className="font-mono text-[11px] font-bold text-fg">{delivery.event}</span>
                          </TD>
                          <TD>
                            <span className="font-mono text-[11px] text-sub">{delivery.endpointLabel}</span>
                          </TD>
                          <TD>
                            <span className="text-xs font-bold text-fg">
                              {integrationNames[delivery.integrationId] ?? delivery.integrationId}
                            </span>
                          </TD>
                          <TD align="center">
                            <Badge tone={deliveryStatusTone(delivery.statusCode)}>{delivery.statusCode}</Badge>
                          </TD>
                          <TD align="right">
                            <span className="font-mono text-xs text-fg">{delivery.attempt}</span>
                          </TD>
                          <TD align="right">
                            <span className="whitespace-nowrap font-mono text-xs text-fg">
                              {formatNumber(delivery.durationMs)} ms
                            </span>
                          </TD>
                          <TD>
                            <span className="whitespace-nowrap font-mono text-[11px] text-sub">
                              {formatDateTime(delivery.timestamp)}
                            </span>
                          </TD>
                          <TD align="right">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                setSelection({ kind: "delivery", id: delivery.id });
                              }}
                              aria-label={`Inspect delivery ${delivery.id}`}
                              className="inline-flex size-10 items-center justify-center border-2 border-ink bg-surface text-fg shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
                            >
                              <ChevronRight size={18} strokeWidth={2.5} aria-hidden="true" />
                            </button>
                          </TD>
                        </TR>
                        {failed ? (
                          <tr className="border-b-2 border-ink bg-muted">
                            <td colSpan={9} className="px-3 py-2 font-mono text-[11px] text-sub">
                              Next retry: scheduled in 15 minutes (static mock). {delivery.responseNote}
                            </td>
                          </tr>
                        ) : null}
                      </Fragment>
                    );
                  })}
                </TBody>
              </TableWrap>
            )}
            <p className="font-mono text-[11px] leading-relaxed text-soft">
              Every endpoint uses a <code className="font-bold">.demo</code> host. Deliveries, retries and response notes
              are simulated locally — no HTTP request leaves this browser.
            </p>
          </div>
        )}
      </Tabs>

      <Drawer
        open={selectedEvent !== null || selectedDelivery !== null}
        onClose={() => setSelection(null)}
        title={selectedEvent ? selectedEvent.action : selectedDelivery ? selectedDelivery.event : "Payload inspector"}
        eyebrow={
          selectedEvent
            ? `Audit event · ${selectedEvent.id}`
            : selectedDelivery
              ? `Webhook delivery · ${selectedDelivery.id}`
              : undefined
        }
        footer={
          selectedEvent || selectedDelivery ? (
            <Button variant="secondary" onClick={() => setSelection(null)}>
              Close
            </Button>
          ) : undefined
        }
      >
        {selectedEvent ? (
          <AuditEventDetail event={selectedEvent} />
        ) : selectedDelivery ? (
          <DeliveryDetail delivery={selectedDelivery} integrationName={integrationNames[selectedDelivery.integrationId] ?? selectedDelivery.integrationId} />
        ) : null}
      </Drawer>
    </>
  );
}

function AuditEventDetail({ event }: { event: AuditEvent }) {
  const actor: AuditActor = event.actor;
  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Event summary" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={AUDIT_CATEGORY_TONE[event.category]}>{event.action}</Badge>
          <Badge tone="outline">{event.category}</Badge>
          <Badge tone="neutral">{actor.type}</Badge>
        </div>
        <p className="text-sm font-bold leading-relaxed text-fg">{event.summary}</p>
      </section>

      <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {[
          { label: "Event ID", value: event.id, mono: true },
          { label: "Actor", value: `${actor.name} · ${actor.role}`, mono: false },
          { label: "Timestamp", value: formatDateTime(event.timestamp), mono: true },
          { label: "Category", value: humanize(event.category), mono: false },
          { label: "Target", value: event.target, mono: true },
          { label: "Action", value: event.action, mono: true },
        ].map((row) => (
          <div key={row.label} className="border-2 border-ink bg-muted p-3">
            <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-soft">{row.label}</dt>
            <dd className={cn("mt-1 break-words text-xs font-bold text-fg", row.mono && "font-mono")}>{row.value}</dd>
          </div>
        ))}
      </dl>

      <CodeCopyBox
        title="Payload JSON"
        code={prettyJson(event.payload)}
        copyLabel="Copy JSON"
        copyDescription={`${event.action} payload is on your clipboard.`}
        codeClassName="max-h-[46vh]"
      />
    </div>
  );
}

function DeliveryDetail({ delivery, integrationName }: { delivery: WebhookDelivery; integrationName: string }) {
  const failed = !isSuccessCode(delivery.statusCode);
  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Delivery summary" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={deliveryStatusTone(delivery.statusCode)}>HTTP {delivery.statusCode}</Badge>
          <Badge tone="outline">Attempt {delivery.attempt}</Badge>
          <Badge tone="neutral">{integrationName}</Badge>
        </div>
        <p className="text-sm font-bold leading-relaxed text-fg">{delivery.responseNote}</p>
        {failed ? (
          <p className="border-2 border-ink bg-amber p-3 font-mono text-[11px] font-bold leading-relaxed text-accent-ink">
            Failed delivery. Next retry: scheduled in 15 minutes (static mock — nothing is queued in a real service).
          </p>
        ) : null}
      </section>

      <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {[
          { label: "Delivery ID", value: delivery.id },
          { label: "Event", value: delivery.event },
          { label: "Integration", value: integrationName },
          { label: "Endpoint label", value: delivery.endpointLabel },
          { label: "Timestamp", value: formatDateTime(delivery.timestamp) },
          { label: "Duration", value: `${formatNumber(delivery.durationMs)} ms` },
        ].map((row) => (
          <div key={row.label} className="border-2 border-ink bg-muted p-3">
            <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-soft">{row.label}</dt>
            <dd className="mt-1 break-words font-mono text-xs font-bold text-fg">{row.value}</dd>
          </div>
        ))}
      </dl>

      <CodeCopyBox
        title="Request headers (mock)"
        code={prettyJson(mockHeaders(delivery))}
        copyLabel="Copy headers"
        copyDescription={`Mock request headers for ${delivery.id} are on your clipboard.`}
      />

      <CodeCopyBox
        title="Request body JSON"
        code={prettyJson(delivery.payload)}
        copyLabel="Copy JSON"
        copyDescription={`${delivery.id} body is on your clipboard.`}
        codeClassName="max-h-[38vh]"
      />

      <section aria-labelledby="delivery-response-heading" className="border-2 border-ink bg-surface p-3">
        <h3
          id="delivery-response-heading"
          className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-soft"
        >
          Response summary
        </h3>
        <p className="mt-1.5 text-sm font-bold text-fg">{delivery.responseNote}</p>
        <p className="mt-1 font-mono text-[11px] text-sub">
          Simulated locally — no network request was made and no third party received this payload.
        </p>
      </section>
    </div>
  );
}
