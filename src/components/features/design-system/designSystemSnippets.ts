/**
 * Copyable TSX snippets for the Design System screen. Every snippet is genuine,
 * compilable usage for the primitives in this repository and uses token
 * utilities only — never literal color values.
 */

export type DesignSystemSlug =
  | "buttons"
  | "badges"
  | "cards"
  | "inputs"
  | "tabs"
  | "modals"
  | "drawers"
  | "tables"
  | "toasts"
  | "sliders"
  | "charts";

export interface DesignSystemEntry {
  slug: DesignSystemSlug;
  name: string;
  summary: string;
}

export const DESIGN_SYSTEM_INDEX: DesignSystemEntry[] = [
  {
    slug: "buttons",
    name: "Buttons",
    summary: "Five variants, three sizes, icon-only controls and physical press feedback.",
  },
  {
    slug: "badges",
    name: "Badges",
    summary: "Compact mono status pills with ink borders and high-contrast tone fills.",
  },
  {
    slug: "cards",
    name: "Cards",
    summary: "Bordered surfaces with hard offset shadows, headers and nested wells.",
  },
  {
    slug: "inputs",
    name: "Inputs",
    summary: "Labelled form controls with hints, error announcements and touch-safe heights.",
  },
  {
    slug: "tabs",
    name: "Tabs",
    summary: "Real tablist semantics with roving tabindex and arrow-key navigation.",
  },
  {
    slug: "modals",
    name: "Modals",
    summary: "Centred dialogs with focus trap, Esc and scrim dismissal, and focus restore.",
  },
  {
    slug: "drawers",
    name: "Drawers",
    summary: "Right-anchored sheets for inspection and editing without leaving the page.",
  },
  {
    slug: "tables",
    name: "Tables",
    summary: "Bordered scroll wrappers, sticky headers, sortable columns and mono numerics.",
  },
  {
    slug: "toasts",
    name: "Toasts",
    summary: "Polite global notifications with tone tiles, dismissal and auto-timeout.",
  },
  {
    slug: "sliders",
    name: "Sliders",
    summary: "Square range inputs, live value chips and token-toned progress meters.",
  },
  {
    slug: "charts",
    name: "Charts",
    summary: "Token-aware Recharts wrappers with text summaries and hidden data tables.",
  },
];

export const DESIGN_SYSTEM_SNIPPETS: Record<DesignSystemSlug, string> = {
  buttons: `import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";

export function DecisionActions() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="primary" size="md">
        <Check size={16} strokeWidth={2.5} aria-hidden="true" />
        Approve artifact
      </Button>
      <Button variant="secondary" size="md">
        Request changes
      </Button>
      <Button variant="danger" size="sm">
        Delete draft
      </Button>
      <Button variant="outline" size="md">
        Cancel
      </Button>
      <Button variant="ghost" size="sm">
        View history
      </Button>
      <IconButton label="Copy summary">
        <Copy size={18} strokeWidth={2.5} aria-hidden="true" />
      </IconButton>
    </div>
  );
}`,

  badges: `import { Badge } from "@/components/ui/Badge";

export function StatusLegend() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone="accent">Active</Badge>
      <Badge tone="cyan">Kestrel Health</Badge>
      <Badge tone="emerald">Paid</Badge>
      <Badge tone="amber">Pending</Badge>
      <Badge tone="coral">Overdue</Badge>
      <Badge tone="neutral">Draft</Badge>
      <Badge tone="outline">v1.2</Badge>
      <Badge tone="inverse">Demo</Badge>
    </div>
  );
}`,

  cards: `import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";

export function MilestoneCard() {
  return (
    <Card shadow="md">
      <CardHeader
        title="Clinician Handoff Summary"
        description="Kestrel Health · Intake triage"
        action={<Badge tone="accent">In review</Badge>}
      />
      <div className="mt-4 border-2 border-ink bg-muted p-3.5">
        <div className="flex items-center justify-between font-mono text-[11px] text-soft">
          <span>Review progress</span>
          <span className="font-bold text-fg">68%</span>
        </div>
        <Progress value={68} label="Clinician Handoff Summary review progress" className="mt-2" />
      </div>
    </Card>
  );
}`,

  inputs: `import { useState } from "react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { Textarea } from "@/components/ui/Textarea";

export function BriefFields() {
  const [email, setEmail] = useState("");
  const [client, setClient] = useState("cli_kestrel");
  const [notify, setNotify] = useState(true);
  const invalid = email.length > 0 && !email.includes("@");
  return (
    <form className="flex flex-col gap-4" noValidate>
      <Input
        id="brief-email"
        label="Reviewer email"
        type="email"
        required
        value={email}
        error={invalid ? "Enter a valid work email address." : undefined}
        hint="Used for simulated review notifications only."
        onChange={(event) => setEmail(event.target.value)}
      />
      <Select id="brief-client" label="Client org" value={client} onChange={(event) => setClient(event.target.value)}>
        <option value="cli_kestrel">Kestrel Health</option>
        <option value="cli_harbor">Harbor Freight Systems</option>
        <option value="cli_solis">Solis Commerce</option>
      </Select>
      <Textarea id="brief-notes" label="Review notes" rows={3} placeholder="Optional context for the client…" />
      <Switch checked={notify} onCheckedChange={setNotify} label="Enable review reminders" />
    </form>
  );
}`,

  tabs: `import { useState } from "react";
import { Tabs } from "@/components/ui/Tabs";

const TABS = [
  { id: "overview", label: "Overview", count: 6 },
  { id: "deliverables", label: "Deliverables", count: 22 },
  { id: "billing", label: "Billing", count: 8 },
];

export function ProjectTabs() {
  const [value, setValue] = useState("overview");
  return (
    <Tabs items={TABS} value={value} onChange={setValue} ariaLabel="Project views">
      {value === "overview" ? <p className="text-sm text-sub">Six active engagements.</p> : null}
      {value === "deliverables" ? <p className="text-sm text-sub">Twenty-two deliverables across clients.</p> : null}
      {value === "billing" ? <p className="text-sm text-sub">Eight invoices in the billing ledger.</p> : null}
    </Tabs>
  );
}`,

  modals: `import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export function ArchiveDialog() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Archive artifact
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Archive artifact"
        description="Archived artifacts stay in the audit log but leave the client review queue."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => setOpen(false)}>
              Archive artifact
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-sub">
          This demo action records an audit event in local state. No artifact leaves this browser.
        </p>
      </Modal>
    </>
  );
}`,

  drawers: `import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";

export function PreviewDrawer() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Preview deliverable
      </Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        eyebrow="Kestrel Health · Intake triage"
        title="Clinician Handoff Summary"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Close
            </Button>
            <Button variant="primary" onClick={() => setOpen(false)}>
              Approve
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-sub">
          The handoff summary condenses a nine-minute intake conversation into a scannable brief.
        </p>
      </Drawer>
    </>
  );
}`,

  tables: `import { TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import { formatUsd } from "@/lib/format";

const ROWS = [
  { id: "inv_014", client: "Kestrel Health", amountUsd: 8400, status: "Sent" },
  { id: "inv_013", client: "Solis Commerce", amountUsd: 5200, status: "Paid" },
];

export function InvoiceTable() {
  return (
    <TableWrap label="Recent invoices" tableClassName="min-w-[560px]">
      <THead>
        <tr>
          <TH>Invoice</TH>
          <TH>Client</TH>
          <TH align="right">Amount</TH>
          <TH align="right">Status</TH>
        </tr>
      </THead>
      <TBody>
        {ROWS.map((row) => (
          <TR key={row.id}>
            <TD><span className="font-mono text-xs font-bold text-fg">{row.id}</span></TD>
            <TD><span className="text-sm text-fg">{row.client}</span></TD>
            <TD align="right"><span className="font-mono text-xs text-fg">{formatUsd(row.amountUsd)}</span></TD>
            <TD align="right"><Badge tone={row.status === "Paid" ? "emerald" : "cyan"}>{row.status}</Badge></TD>
          </TR>
        ))}
      </TBody>
    </TableWrap>
  );
}`,

  toasts: `import { Button } from "@/components/ui/Button";
import { useToast } from "@/providers/ToastProvider";

export function SaveActions() {
  const { toast } = useToast();
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="primary"
        onClick={() =>
          toast({
            title: "Branding saved",
            description: "Workspace name and accent persisted in this browser.",
            tone: "success",
          })
        }
      >
        Save branding
      </Button>
      <Button
        variant="danger"
        onClick={() =>
          toast({
            title: "Clipboard unavailable",
            description: "Select the value manually and copy it.",
            tone: "error",
          })
        }
      >
        Simulate copy error
      </Button>
    </div>
  );
}`,

  sliders: `import { useState } from "react";
import { Progress, type ProgressTone } from "@/components/ui/Progress";
import { Slider } from "@/components/ui/Slider";
import { formatNumber, formatPercent } from "@/lib/format";

export function QuotaControls() {
  const [threshold, setThreshold] = useState(80);
  const tone: ProgressTone = threshold > 90 ? "coral" : threshold > 75 ? "amber" : "accent";
  return (
    <div className="flex flex-col gap-5 border-2 border-ink bg-surface p-4 shadow-brutal-sm">
      <Slider
        id="quota-alert-threshold"
        label="Quota alert threshold"
        min={50}
        max={100}
        value={threshold}
        onValueChange={setThreshold}
        formatValue={(value) => formatPercent(value, 0)}
        hint="Warn the delivery team once December usage crosses this share of the 2.5M token quota."
      />
      <div>
        <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-soft">
          <span>1,972,400 of 2,500,000 tokens</span>
          <span className="font-bold text-fg">{formatPercent(78.9)}</span>
        </div>
        <Progress value={78.9} label="December 2026 token quota used" tone={tone} size="lg" />
        <p className="mt-1.5 font-mono text-[11px] text-soft">{formatNumber(527600)} tokens remaining</p>
      </div>
    </div>
  );
}`,

  charts: `import { SpendRevenueChart } from "@/components/charts/SpendRevenueChart";
import { getMonthlyUsage } from "@/data/selectors";
import { referenceData } from "@/data/seed";

export function UsageTrendCard() {
  const monthly = getMonthlyUsage(referenceData.usageEvents);
  return (
    <section aria-labelledby="usage-trend-heading" className="border-2 border-ink bg-surface p-5 shadow-brutal-sm">
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Jul–Dec 2026</p>
      <h2 id="usage-trend-heading" className="mt-1 font-display text-lg font-black uppercase tracking-tight text-fg">
        Token spend vs billed revenue
      </h2>
      <div className="mt-4">
        <SpendRevenueChart data={monthly} height={300} />
      </div>
    </section>
  );
}`,
};
