import { getClient } from "@/data/selectors";
import { formatDate, formatUsd } from "@/lib/format";
import { INVOICE_STATUS_LABEL } from "@/lib/status";
import type { Invoice } from "@/types";

/**
 * Print-only invoice sheet. Uses a nested light theme so the printed page is
 * always dark ink on white paper regardless of the active screen theme.
 */
export function InvoicePrintSheet({
  invoice,
  brandName,
  projectName,
}: {
  invoice: Invoice | null;
  brandName: string;
  projectName: string;
}) {
  if (!invoice) return null;
  const client = getClient(invoice.clientId);
  const subtotal = invoice.lineItems.reduce((sum, item) => sum + item.quantity * item.unitPriceUsd, 0);

  return (
    <div className="hidden print:block" data-theme="light">
      <article className="print-exact mx-auto max-w-[820px] border-2 border-ink bg-white-0 p-8 text-fg">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b-[3px] border-ink pb-6">
          <div className="flex items-start gap-3">
            <span className="flex size-12 items-center justify-center border-2 border-ink bg-accent font-display text-lg font-black text-accent-ink">
              AV
            </span>
            <div>
              <p className="font-display text-2xl font-black uppercase leading-none tracking-tight text-fg">
                {brandName}
              </p>
              <p className="mt-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-sub">
                AI agency client invoice
              </p>
              <p className="mt-2 text-xs leading-relaxed text-sub">
                Billing contact: Maya Okafor, Owner · maya@northbeam.studio
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-sub">Invoice</p>
            <p className="font-display text-3xl font-black uppercase leading-none tracking-tight text-fg">
              {invoice.number}
            </p>
            <p className="mt-2 inline-block border-2 border-ink px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wide text-fg">
              {INVOICE_STATUS_LABEL[invoice.status]}
            </p>
          </div>
        </header>

        <section className="grid grid-cols-1 gap-6 border-b-2 border-ink py-6 sm:grid-cols-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-sub">Bill from</p>
            <p className="mt-1.5 text-sm font-bold text-fg">{brandName}</p>
            <p className="mt-1 text-xs leading-relaxed text-sub">
              Maya Okafor, Owner
              <br />
              maya@northbeam.studio
              <br />
              Remit by ACH and reference {invoice.number}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-sub">Bill to</p>
            <p className="mt-1.5 text-sm font-bold text-fg">{client?.name ?? "Client"}</p>
            <p className="mt-1 text-xs leading-relaxed text-sub">
              {client?.contactName ?? "Primary contact"}
              <br />
              {client?.contactEmail ?? "billing@client.example"}
              <br />
              {client?.industry ?? "Client organization"}
            </p>
          </div>
          <dl className="flex flex-col gap-1.5 text-xs">
            <div className="flex justify-between gap-3">
              <dt className="font-mono font-bold uppercase tracking-wide text-sub">Issued</dt>
              <dd className="font-mono font-bold text-fg">{formatDate(invoice.issueDate)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="font-mono font-bold uppercase tracking-wide text-sub">Due</dt>
              <dd className="font-mono font-bold text-fg">{formatDate(invoice.dueDate)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="font-mono font-bold uppercase tracking-wide text-sub">Project</dt>
              <dd className="text-right font-bold text-fg">{projectName}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="font-mono font-bold uppercase tracking-wide text-sub">Milestone</dt>
              <dd className="text-right font-bold text-fg">{invoice.milestoneTitle}</dd>
            </div>
            {invoice.paidAt ? (
              <div className="flex justify-between gap-3">
                <dt className="font-mono font-bold uppercase tracking-wide text-sub">Paid</dt>
                <dd className="font-mono font-bold text-fg">{formatDate(invoice.paidAt)}</dd>
              </div>
            ) : null}
          </dl>
        </section>

        <section className="py-6">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-ink">
                <th scope="col" className="py-2 pr-3 font-mono text-[10px] font-bold uppercase tracking-wide text-sub">
                  Description
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-mono text-[10px] font-bold uppercase tracking-wide text-sub">
                  Qty
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-mono text-[10px] font-bold uppercase tracking-wide text-sub">
                  Unit price
                </th>
                <th scope="col" className="py-2 text-right font-mono text-[10px] font-bold uppercase tracking-wide text-sub">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {invoice.lineItems.map((item) => (
                <tr key={item.id} className="border-b border-ink">
                  <td className="py-2.5 pr-3 font-bold text-fg">{item.description}</td>
                  <td className="py-2.5 pr-3 text-right font-mono text-fg">{item.quantity}</td>
                  <td className="py-2.5 pr-3 text-right font-mono text-fg">{formatUsd(item.unitPriceUsd)}</td>
                  <td className="py-2.5 text-right font-mono font-bold text-fg">
                    {formatUsd(item.quantity * item.unitPriceUsd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="flex flex-col gap-6 border-t-2 border-ink pt-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-md">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-sub">Payment terms</p>
            <p className="mt-1.5 text-xs leading-relaxed text-fg">{invoice.notes}</p>
            <p className="mt-2 text-xs leading-relaxed text-sub">
              Mock invoice for the AgentVault demo workspace. No payment was requested, processed or owed.
            </p>
          </div>
          <dl className="w-full shrink-0 border-2 border-ink p-4 text-sm sm:w-72">
            <div className="flex justify-between gap-4">
              <dt className="text-sub">Subtotal</dt>
              <dd className="font-mono font-bold text-fg">{formatUsd(subtotal)}</dd>
            </div>
            <div className="mt-2 flex justify-between gap-4">
              <dt className="text-sub">Tax (0% demo)</dt>
              <dd className="font-mono font-bold text-fg">{formatUsd(0)}</dd>
            </div>
            <div className="mt-3 flex justify-between gap-4 border-t-2 border-ink pt-3">
              <dt className="font-display text-base font-black uppercase tracking-tight text-fg">Total due</dt>
              <dd className="font-mono text-base font-bold text-fg">{formatUsd(subtotal)}</dd>
            </div>
          </dl>
        </section>

        <footer className="mt-8 border-t-2 border-ink pt-4 font-mono text-[10px] uppercase tracking-wide text-sub">
          {brandName} · {invoice.number} · Generated by AgentVault for demo purposes only
        </footer>
      </article>
    </div>
  );
}
