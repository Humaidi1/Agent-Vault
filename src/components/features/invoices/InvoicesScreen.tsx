"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Plus,
  Printer,
  Receipt,
  Search,
  Send,
  Trash2,
  TriangleAlert,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { useAppState } from "@/providers/AppStateProvider";
import { seedClients } from "@/data/projects";
import { getClient, getInvoiceSummary, getInvoiceTotal } from "@/data/selectors";
import { formatDate, formatUsd } from "@/lib/format";
import { INVOICE_STATUS_LABEL, INVOICE_STATUS_TONE } from "@/lib/status";
import type { Invoice, InvoiceStatus } from "@/types";
import { NewInvoiceModal } from "@/components/features/invoices/NewInvoiceModal";
import { InvoicePrintSheet } from "@/components/features/invoices/InvoicePrintSheet";

function SummaryCard({
  label,
  value,
  context,
  icon: Icon,
  tileClass,
}: {
  label: string;
  value: string;
  context: string;
  icon: LucideIcon;
  tileClass: string;
}) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-soft">{label}</p>
        <span className={`flex size-10 shrink-0 items-center justify-center border-2 border-ink shadow-brutal-sm ${tileClass}`}>
          <Icon size={18} strokeWidth={2.5} aria-hidden="true" />
        </span>
      </div>
      <div>
        <p className="font-mono text-2xl font-bold leading-none tracking-tight text-fg sm:text-3xl">{value}</p>
        <p className="mt-2 text-xs leading-relaxed text-soft">{context}</p>
      </div>
    </Card>
  );
}

export function InvoicesScreen() {
  const { state, sendInvoice, markInvoicePaid, deleteDraftInvoice, toast } = useAppState();
  const router = useRouter();
  const searchParams = useSearchParams();
  const newParam = searchParams.get("new");

  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "all">("all");
  const [clientFilter, setClientFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(() => newParam === "1");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const invoices = state.invoices;
  const summary = getInvoiceSummary(invoices);
  const projectNames = useMemo(
    () => Object.fromEntries(state.projects.map((project) => [project.id, project.name])),
    [state.projects],
  );

  const sorted = useMemo(
    () =>
      [...invoices].sort(
        (a, b) => b.issueDate.localeCompare(a.issueDate) || b.number.localeCompare(a.number),
      ),
    [invoices],
  );

  const search = query.trim().toLowerCase();
  const filtered = sorted.filter((invoice) => {
    if (statusFilter !== "all" && invoice.status !== statusFilter) return false;
    if (clientFilter !== "all" && invoice.clientId !== clientFilter) return false;
    if (search) {
      const haystack = `${invoice.number} ${invoice.milestoneTitle} ${getClient(invoice.clientId)?.name ?? ""} ${
        projectNames[invoice.projectId] ?? ""
      }`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });

  const counts: Record<InvoiceStatus | "all", number> = {
    all: invoices.length,
    draft: invoices.filter((invoice) => invoice.status === "draft").length,
    sent: invoices.filter((invoice) => invoice.status === "sent").length,
    paid: invoices.filter((invoice) => invoice.status === "paid").length,
    overdue: invoices.filter((invoice) => invoice.status === "overdue").length,
  };

  const filtersActive = statusFilter !== "all" || clientFilter !== "all" || query.trim() !== "";
  const clearFilters = () => {
    setStatusFilter("all");
    setClientFilter("all");
    setQuery("");
  };

  const selectedInvoice = selectedId ? invoices.find((invoice) => invoice.id === selectedId) ?? null : null;
  const printInvoice = selectedInvoice ?? sorted[0] ?? null;
  const printProjectName = printInvoice ? projectNames[printInvoice.projectId] ?? printInvoice.projectId : "";

  const closeNewModal = () => {
    setNewOpen(false);
    if (newParam === "1") router.replace("/invoices", { scroll: false });
  };

  const openDrawer = (invoiceId: string) => {
    setConfirmDelete(false);
    setSelectedId(invoiceId);
  };

  const closeDrawer = () => {
    setConfirmDelete(false);
    setSelectedId(null);
  };

  const handleCreated = (invoice: Invoice) => {
    closeNewModal();
    setConfirmDelete(false);
    setSelectedId(invoice.id);
    toast({
      title: "Draft invoice created",
      description: `${invoice.number} saved as Draft for ${getClient(invoice.clientId)?.name ?? "client"}.`,
      tone: "success",
    });
  };

  const handleSend = (invoice: Invoice) => {
    sendInvoice(invoice.id);
    toast({
      title: "Invoice sent (simulated)",
      description: `${invoice.number} marked Sent. No email was delivered in this demo.`,
      tone: "success",
    });
  };

  const handleRecordPayment = (invoice: Invoice) => {
    markInvoicePaid(invoice.id);
    toast({
      title: "Payment recorded",
      description: `${invoice.number} marked Paid for ${formatUsd(getInvoiceTotal(invoice))}. No payment processor was contacted.`,
      tone: "success",
    });
  };

  const handleDeleteDraft = (invoice: Invoice) => {
    deleteDraftInvoice(invoice.id);
    closeDrawer();
    toast({
      title: "Draft deleted",
      description: `${invoice.number} was removed from the workspace and an invoice.draft_deleted audit event was appended.`,
      tone: "warning",
    });
  };

  const tabs = (["all", "draft", "sent", "paid", "overdue"] as const).map((key) => ({
    id: key,
    label: key === "all" ? "All" : INVOICE_STATUS_LABEL[key],
    count: counts[key],
  }));

  return (
    <>
      <div className="flex flex-col gap-6 sm:gap-8 print:hidden">
        <PageHeader
          eyebrow="Usage & Billing · /invoices"
          title="Invoices & milestones"
          description="Eight seeded invoices across draft, sent, paid and overdue states. Create drafts, simulate sending, record payments and print a clean single-document invoice."
          actions={
            <Button
              variant="primary"
              leftIcon={<Plus size={16} strokeWidth={2.5} aria-hidden="true" />}
              onClick={() => setNewOpen(true)}
            >
              New invoice
            </Button>
          }
        />

        <section aria-label="Invoice summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Outstanding"
            value={formatUsd(summary.outstandingUsd)}
            context={`${summary.outstandingCount} open · ${summary.sentCount} sent · ${summary.overdueCount} overdue`}
            icon={Wallet}
            tileClass="bg-accent text-accent-ink"
          />
          <SummaryCard
            label="Overdue"
            value={formatUsd(summary.overdueUsd)}
            context={`${summary.overdueCount} invoices past due and awaiting payment`}
            icon={TriangleAlert}
            tileClass="bg-coral text-accent-ink"
          />
          <SummaryCard
            label="Paid · all time"
            value={formatUsd(summary.paidUsd)}
            context={`${summary.paidCount} invoices paid in full`}
            icon={CheckCircle2}
            tileClass="bg-emerald text-accent-ink"
          />
          <SummaryCard
            label="Drafts"
            value={formatUsd(summary.draftUsd)}
            context={`${summary.draftCount} draft invoices not sent yet`}
            icon={FileText}
            tileClass="bg-muted text-fg"
          />
        </section>

        <Card className="flex flex-col gap-4">
          <Tabs
            items={tabs}
            value={statusFilter}
            onChange={(value) => setStatusFilter(value as InvoiceStatus | "all")}
            ariaLabel="Filter invoices by status"
          />
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-2 xl:grid-cols-[1.6fr_1fr_auto]">
            <Input
              id="invoices-search"
              label="Search invoices"
              type="search"
              value={query}
              placeholder="Invoice number, client, project or milestone…"
              onChange={(event) => setQuery(event.target.value)}
            />
            <Select
              id="invoices-client"
              label="Client"
              value={clientFilter}
              onChange={(event) => setClientFilter(event.target.value)}
            >
              <option value="all">All clients</option>
              {seedClients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </Select>
            <div className="flex items-center gap-2">
              {filtersActive ? (
                <Button
                  variant="outline"
                  onClick={clearFilters}
                  leftIcon={<X size={15} strokeWidth={2.5} aria-hidden="true" />}
                >
                  Clear filters
                </Button>
              ) : (
                <span className="inline-flex h-11 items-center gap-1.5 border-2 border-ink bg-muted px-3 font-mono text-[11px] font-bold uppercase tracking-wide text-soft">
                  <Search size={14} strokeWidth={2.5} aria-hidden="true" />
                  {filtered.length} of {invoices.length}
                </span>
              )}
            </div>
          </div>
        </Card>

        {filtered.length === 0 ? (
          <EmptyState
            title="No invoices match these filters"
            description="Try another status tab, client or search term. Clearing filters brings back all seeded invoices."
            icon={Receipt}
            action={
              <Button variant="primary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <TableWrap label="Invoices" tableClassName="min-w-[900px]">
            <THead>
              <tr>
                <TH>Invoice no</TH>
                <TH>Client</TH>
                <TH>Milestone / Project</TH>
                <TH>Issued</TH>
                <TH>Due</TH>
                <TH align="right">Amount</TH>
                <TH>Status</TH>
                <TH align="right">Open</TH>
              </tr>
            </THead>
            <TBody>
              {filtered.map((invoice) => {
                const client = getClient(invoice.clientId);
                return (
                  <TR key={invoice.id} onClick={() => openDrawer(invoice.id)}>
                    <TD>
                      <span className="font-mono text-xs font-bold text-fg">{invoice.number}</span>
                    </TD>
                    <TD>
                      <span className="text-xs font-bold text-fg">{client?.name ?? "Client"}</span>
                    </TD>
                    <TD>
                      <p className="text-xs font-bold text-fg">{invoice.milestoneTitle}</p>
                      <p className="mt-0.5 text-[11px] text-soft">{projectNames[invoice.projectId] ?? invoice.projectId}</p>
                    </TD>
                    <TD>
                      <span className="whitespace-nowrap font-mono text-xs text-fg">{formatDate(invoice.issueDate)}</span>
                    </TD>
                    <TD>
                      <span className="whitespace-nowrap font-mono text-xs text-fg">{formatDate(invoice.dueDate)}</span>
                    </TD>
                    <TD align="right">
                      <span className="whitespace-nowrap font-mono text-xs font-bold text-fg">
                        {formatUsd(getInvoiceTotal(invoice))}
                      </span>
                    </TD>
                    <TD>
                      <Badge tone={INVOICE_STATUS_TONE[invoice.status]}>{INVOICE_STATUS_LABEL[invoice.status]}</Badge>
                    </TD>
                    <TD align="right">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          openDrawer(invoice.id);
                        }}
                        aria-label={`Open invoice ${invoice.number}`}
                        className="inline-flex size-10 items-center justify-center border-2 border-ink bg-surface text-fg shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
                      >
                        <ChevronRight size={18} strokeWidth={2.5} aria-hidden="true" />
                      </button>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </TableWrap>
        )}

        <p className="font-mono text-[11px] leading-relaxed text-soft">
          Sending, recording payments and deleting drafts are local simulations. No payment processor, email service or
          bank is contacted. Print / Save PDF renders the clean sheet at the bottom of this page.
        </p>

        <Drawer
          open={selectedInvoice !== null}
          onClose={closeDrawer}
          title={selectedInvoice?.number ?? "Invoice"}
          eyebrow={
            selectedInvoice
              ? `${getClient(selectedInvoice.clientId)?.name ?? "Client"} · ${selectedInvoice.milestoneTitle}`
              : undefined
          }
          footer={
            selectedInvoice ? (
              <>
                {selectedInvoice.status === "draft" ? (
                  <Button
                    variant="outline"
                    onClick={() => setConfirmDelete(true)}
                    leftIcon={<Trash2 size={15} strokeWidth={2.5} aria-hidden="true" />}
                  >
                    Delete draft
                  </Button>
                ) : null}
                <Button
                  variant="secondary"
                  onClick={() => window.print()}
                  leftIcon={<Printer size={15} strokeWidth={2.5} aria-hidden="true" />}
                >
                  Print / Save PDF
                </Button>
                {selectedInvoice.status === "draft" ? (
                  <Button
                    variant="primary"
                    onClick={() => handleSend(selectedInvoice)}
                    leftIcon={<Send size={15} strokeWidth={2.5} aria-hidden="true" />}
                  >
                    Send invoice
                  </Button>
                ) : null}
                {selectedInvoice.status === "sent" || selectedInvoice.status === "overdue" ? (
                  <Button
                    variant="primary"
                    onClick={() => handleRecordPayment(selectedInvoice)}
                    leftIcon={<CheckCircle2 size={15} strokeWidth={2.5} aria-hidden="true" />}
                  >
                    Record payment
                  </Button>
                ) : null}
              </>
            ) : undefined
          }
        >
          {selectedInvoice ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge tone={INVOICE_STATUS_TONE[selectedInvoice.status]}>
                  {INVOICE_STATUS_LABEL[selectedInvoice.status]}
                </Badge>
                <div className="text-right">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Amount due</p>
                  <p className="font-mono text-2xl font-bold leading-tight text-fg">
                    {formatUsd(getInvoiceTotal(selectedInvoice))}
                  </p>
                </div>
              </div>

              {selectedInvoice.status === "paid" ? (
                <div className="flex items-start gap-3 border-2 border-ink bg-emerald p-3 text-accent-ink">
                  <CheckCircle2 size={20} strokeWidth={2.5} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-bold">Paid in full</p>
                    <p className="mt-0.5 font-mono text-[11px]">
                      Payment recorded {selectedInvoice.paidAt ? formatDate(selectedInvoice.paidAt) : "—"}. No further
                      action needed.
                    </p>
                  </div>
                </div>
              ) : null}

              {confirmDelete && selectedInvoice.status === "draft" ? (
                <div className="border-2 border-ink bg-muted p-3">
                  <p className="text-sm font-bold text-fg">Delete draft {selectedInvoice.number}?</p>
                  <p className="mt-1 text-xs leading-relaxed text-sub">
                    This removes the draft from workspace state and appends an invoice.draft_deleted audit event. It
                    cannot be undone.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setConfirmDelete(false)}>
                      Cancel
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDeleteDraft(selectedInvoice)}
                      leftIcon={<Trash2 size={14} strokeWidth={2.5} aria-hidden="true" />}
                    >
                      Confirm delete
                    </Button>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="border-2 border-ink bg-muted p-3">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-soft">Bill from</p>
                  <p className="mt-1.5 text-sm font-bold text-fg">{state.brandName}</p>
                  <p className="mt-1 text-xs leading-relaxed text-sub">
                    Maya Okafor, Owner
                    <br />
                    maya@northbeam.studio
                    <br />
                    Remit by ACH · reference {selectedInvoice.number}
                  </p>
                </div>
                <div className="border-2 border-ink bg-muted p-3">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-soft">Bill to</p>
                  <p className="mt-1.5 text-sm font-bold text-fg">
                    {getClient(selectedInvoice.clientId)?.name ?? "Client"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-sub">
                    {getClient(selectedInvoice.clientId)?.contactName ?? "Primary contact"}
                    <br />
                    {getClient(selectedInvoice.clientId)?.contactEmail ?? "billing@client.example"}
                    <br />
                    {getClient(selectedInvoice.clientId)?.industry ?? "Client organization"}
                  </p>
                </div>
              </div>

              <div className="border-2 border-ink">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[440px] border-collapse text-left text-sm">
                    <thead className="bg-muted">
                      <tr>
                        <th scope="col" className="border-b-2 border-ink px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wide text-fg">
                          Description
                        </th>
                        <th scope="col" className="border-b-2 border-ink px-3 py-2 text-right font-mono text-[10px] font-bold uppercase tracking-wide text-fg">
                          Qty
                        </th>
                        <th scope="col" className="border-b-2 border-ink px-3 py-2 text-right font-mono text-[10px] font-bold uppercase tracking-wide text-fg">
                          Unit
                        </th>
                        <th scope="col" className="border-b-2 border-ink px-3 py-2 text-right font-mono text-[10px] font-bold uppercase tracking-wide text-fg">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y-2 divide-ink-subtle">
                      {selectedInvoice.lineItems.map((item) => (
                        <tr key={item.id}>
                          <td className="px-3 py-2.5 text-xs font-bold text-fg">{item.description}</td>
                          <td className="px-3 py-2.5 text-right font-mono text-xs text-fg">{item.quantity}</td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs text-fg">
                            {formatUsd(item.unitPriceUsd)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs font-bold text-fg">
                            {formatUsd(item.quantity * item.unitPriceUsd)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <dl className="ml-auto w-full max-w-xs border-2 border-ink bg-bg p-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-sub">Subtotal</dt>
                  <dd className="font-mono text-xs font-bold text-fg">{formatUsd(getInvoiceTotal(selectedInvoice))}</dd>
                </div>
                <div className="mt-2 flex items-center justify-between gap-4">
                  <dt className="text-sub">Tax (0% demo)</dt>
                  <dd className="font-mono text-xs font-bold text-fg">{formatUsd(0)}</dd>
                </div>
                <div className="mt-2 flex items-center justify-between gap-4 border-t-2 border-ink pt-2">
                  <dt className="font-display text-sm font-black uppercase tracking-tight text-fg">Total</dt>
                  <dd className="font-mono text-sm font-bold text-fg">{formatUsd(getInvoiceTotal(selectedInvoice))}</dd>
                </div>
              </dl>

              <div className="border-2 border-ink bg-surface p-3">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-soft">Milestone & terms</p>
                <p className="mt-1.5 text-sm font-bold text-fg">{selectedInvoice.milestoneTitle}</p>
                <p className="mt-0.5 text-xs text-soft">
                  {projectNames[selectedInvoice.projectId] ?? selectedInvoice.projectId}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-sub">{selectedInvoice.notes}</p>
              </div>

              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-soft">Activity</p>
                <dl className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="border-2 border-ink bg-muted p-2.5">
                    <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Issued</dt>
                    <dd className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-fg">
                      <FileText size={13} strokeWidth={2.5} aria-hidden="true" />
                      {formatDate(selectedInvoice.issueDate)}
                    </dd>
                  </div>
                  <div className="border-2 border-ink bg-muted p-2.5">
                    <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Due</dt>
                    <dd className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-fg">
                      <Clock size={13} strokeWidth={2.5} aria-hidden="true" />
                      {formatDate(selectedInvoice.dueDate)}
                    </dd>
                  </div>
                  <div className="border-2 border-ink bg-muted p-2.5">
                    <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Paid</dt>
                    <dd className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-fg">
                      <CheckCircle2 size={13} strokeWidth={2.5} aria-hidden="true" />
                      {selectedInvoice.paidAt ? formatDate(selectedInvoice.paidAt) : "Not yet"}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          ) : null}
        </Drawer>

        {newOpen ? <NewInvoiceModal open={newOpen} onClose={closeNewModal} onCreated={handleCreated} /> : null}
      </div>

      <InvoicePrintSheet invoice={printInvoice} brandName={state.brandName} projectName={printProjectName} />
    </>
  );
}
