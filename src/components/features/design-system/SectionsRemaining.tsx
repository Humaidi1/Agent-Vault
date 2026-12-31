"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Info,
  Layers,
  PanelRight,
  Sparkles,
  TriangleAlert,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { Modal } from "@/components/ui/Modal";
import { Progress, type ProgressTone } from "@/components/ui/Progress";
import { Slider } from "@/components/ui/Slider";
import { SortableTH, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { CacheSplitChart } from "@/components/charts/CacheSplitChart";
import { MiniBarChart } from "@/components/charts/MiniBarChart";
import { MiniSparkline } from "@/components/charts/MiniSparkline";
import { ModelCostChart } from "@/components/charts/ModelCostChart";
import { SpendRevenueChart } from "@/components/charts/SpendRevenueChart";
import { referenceData, seedInvoices } from "@/data/seed";
import { getCacheStats, getClientName, getInvoiceTotal, getModelBreakdown, getMonthlyUsage } from "@/data/selectors";
import { formatNumber, formatPercent, formatUsd, formatDate } from "@/lib/format";
import { useAppState } from "@/providers/AppStateProvider";
import {
  AnatomyCallout,
  DemoPanel,
  DesignSystemSection,
  MatrixTable,
  SpecimenTile,
  SnippetHint,
} from "./DesignSystemSection";

/* -------------------------------------------------------------------------- */
/* 05 · Tabs                                                                  */
/* -------------------------------------------------------------------------- */

const PROJECT_TAB_ITEMS = [
  { id: "overview", label: "Overview", count: 6 },
  { id: "deliverables", label: "Deliverables", count: 22 },
  { id: "billing", label: "Billing", count: 8 },
];

export function TabsSection() {
  const [tab, setTab] = useState("overview");
  const [verticalTab, setVerticalTab] = useState("all");
  const [compactTab, setCompactTab] = useState("activity");

  return (
    <DesignSystemSection
      slug="tabs"
      index={5}
      name="Tabs"
      summary="Real tablist semantics with roving tabindex, arrow-key navigation and optional count chips."
      anatomy={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Live anatomy · horizontal tablist with count chips">
            <Tabs
              items={PROJECT_TAB_ITEMS}
              value={tab}
              onChange={setTab}
              ariaLabel="Design system tab anatomy"
              idPrefix="ds-anatomy-tabs"
            >
              <div className="border-2 border-ink bg-bg p-4 text-sm leading-relaxed text-sub">
                {tab === "overview" ? (
                  <p>Six active client engagements share one workspace and one audit trail.</p>
                ) : null}
                {tab === "deliverables" ? (
                  <p>Deliverables move from drafting to in review to approved inside each project.</p>
                ) : null}
                {tab === "billing" ? (
                  <p>Invoices are derived from milestone totals and tracked from draft through paid.</p>
                ) : null}
              </div>
            </Tabs>
          </DemoPanel>
          <ol className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            <AnatomyCallout index={1} title="Tablist and tabs">
              The wrapper owns <code className="font-bold">role=&quot;tablist&quot;</code> with an aria-label.
              Each trigger is a real button with <code className="font-bold">role=&quot;tab&quot;</code>.
            </AnatomyCallout>
            <AnatomyCallout index={2} title="Selection state">
              The active tab gets <code className="font-bold">aria-selected=&quot;true&quot;</code> and the accent fill.
              Inactive tabs sit on surface with ink text.
            </AnatomyCallout>
            <AnatomyCallout index={3} title="Roving tabindex">
              Only the selected tab is in the tab order. Arrow keys move between tabs, Home jumps first and End jumps
              last.
            </AnatomyCallout>
            <AnatomyCallout index={4} title="Panel wiring">
              The panel gets <code className="font-bold">role=&quot;tabpanel&quot;</code>, aria-labelledby pointing at
              the active tab and tabIndex 0 so long content can be scrolled by keyboard.
            </AnatomyCallout>
            <AnatomyCallout index={5} title="Count chips">
              Optional counts render as bordered mono chips. They are supplementary labels; the tab name still carries
              the meaning.
            </AnatomyCallout>
            <AnatomyCallout index={6} title="Overflow">
              Tablists scroll horizontally rather than wrapping, keeping a predictable single row on narrow screens.
            </AnatomyCallout>
          </ol>
        </div>
      }
      variants={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Horizontal · with counts">
            <Tabs
              items={PROJECT_TAB_ITEMS}
              value={tab}
              onChange={setTab}
              ariaLabel="Horizontal tabs with counts"
              idPrefix="ds-var-horizontal"
            >
              <p className="border-2 border-ink bg-bg p-4 text-sm text-sub">
                Active view: <span className="font-bold text-fg">{tab}</span>
              </p>
            </Tabs>
          </DemoPanel>
          <DemoPanel title="Vertical · side navigation on desktop">
            <Tabs
              items={[
                { id: "all", label: "All events", count: 36 },
                { id: "usage", label: "Usage" },
                { id: "billing", label: "Invoices" },
                { id: "keys", label: "API keys" },
              ]}
              value={verticalTab}
              onChange={setVerticalTab}
              ariaLabel="Vertical tab variants"
              orientation="vertical"
              idPrefix="ds-var-vertical"
            >
              <div className="border-2 border-ink bg-bg p-4 text-sm text-sub">
                {verticalTab === "all" ? "Every mutation appends a typed, JSON-safe audit event." : null}
                {verticalTab === "usage" ? "Usage events aggregate into spend, cache and quota selectors." : null}
                {verticalTab === "billing" ? "Invoice status changes append audit events with invoice numbers." : null}
                {verticalTab === "keys" ? "Only masked key prefixes and last-four suffixes are stored." : null}
              </div>
            </Tabs>
          </DemoPanel>
          <SnippetHint>
            Use Tabs for switching sibling views in place. For route-level navigation, keep links in the sidebar or
            topbar instead so the URL remains shareable.
          </SnippetHint>
        </div>
      }
      sizes={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Tab density comparison">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">
                  Default tab height · 40px
                </span>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex h-10 items-center gap-2 border-2 border-ink bg-accent px-3 font-mono text-xs font-bold uppercase tracking-wide text-accent-ink shadow-brutal-sm">
                    Overview <span className="border-2 border-ink bg-surface px-1 text-[10px] text-fg">6</span>
                  </span>
                  <span className="inline-flex h-10 items-center gap-2 border-2 border-ink bg-surface px-3 font-mono text-xs font-bold uppercase tracking-wide text-fg shadow-brutal-sm">
                    Deliverables <span className="border-2 border-ink bg-muted px-1 text-[10px] text-fg">22</span>
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">
                  Compact label only · no count chips
                </span>
                <Tabs
                  items={[
                    { id: "activity", label: "Activity" },
                    { id: "webhooks", label: "Webhook deliveries" },
                  ]}
                  value={compactTab}
                  onChange={setCompactTab}
                  ariaLabel="Compact labels demo"
                  idPrefix="ds-size-tabs"
                >
                  <p className="border-2 border-ink bg-bg p-3 text-xs text-sub">
                    {compactTab === "activity"
                      ? "Label-only tabs rely on clear nouns and clear selection contrast."
                      : "Longer labels stay on one line and scroll the tablist on narrow screens."}
                  </p>
                </Tabs>
              </div>
            </div>
          </DemoPanel>
          <SnippetHint>
            Tabs ship one height (h-10) so targets stay comfortable and rows align with buttons and inputs. Long
            labels truncate only in the surrounding layout, never inside the tab.
          </SnippetHint>
        </div>
      }
      states={
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <SpecimenTile label="Selected" note="aria-selected=true · bg-accent text-accent-ink">
            <span className="inline-flex h-10 items-center border-2 border-ink bg-accent px-3 font-mono text-xs font-bold uppercase tracking-wide text-accent-ink shadow-brutal-sm">
              Overview
            </span>
          </SpecimenTile>
          <SpecimenTile label="Unselected" note="aria-selected=false · bg-surface text-fg">
            <span className="inline-flex h-10 items-center border-2 border-ink bg-surface px-3 font-mono text-xs font-bold uppercase tracking-wide text-fg shadow-brutal-sm">
              Deliverables
            </span>
          </SpecimenTile>
          <SpecimenTile label="Keyboard focus" note="3px accent outline offset 2px on the tab trigger">
            <span className="inline-flex h-10 items-center border-2 border-ink bg-accent px-3 font-mono text-xs font-bold uppercase tracking-wide text-accent-ink shadow-brutal-sm outline-3 outline-offset-2 outline-accent">
              Billing
            </span>
          </SpecimenTile>
          <SpecimenTile label="Pressed" note="Shared press physics translates 3px and collapses the shadow">
            <span className="inline-flex h-10 translate-x-[3px] translate-y-[3px] items-center border-2 border-ink bg-surface px-3 font-mono text-xs font-bold uppercase tracking-wide text-fg">
              Deliverables
            </span>
          </SpecimenTile>
          <SpecimenTile label="Count chip states" note="Selected chip sits on surface; inactive chip on muted">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-fg">
              <span className="border-2 border-ink bg-accent px-1.5 py-0.5 text-accent-ink">selected</span>
              <span className="border-2 border-ink bg-muted px-1.5 py-0.5">default</span>
            </span>
          </SpecimenTile>
          <SpecimenTile label="No panel" note="Omit children when tabs only toggle sibling content">
            <span className="font-mono text-[11px] leading-relaxed text-sub">
              Panel is optional; tablist keyboard behavior still applies.
            </span>
          </SpecimenTile>
        </div>
      }
      matrix={
        <MatrixTable
          caption="Tabs composition matrix"
          columns={["Specimen", "API", "Use when"]}
          rows={[
            {
              label: "Horizontal",
              cells: [
                <span key="sp" className="inline-flex h-8 items-center border-2 border-ink bg-accent px-2 font-mono text-[10px] font-bold uppercase text-accent-ink">
                  Overview
                </span>,
                <code key="api" className="font-mono text-[11px] text-fg">
                  orientation=&quot;horizontal&quot;
                </code>,
                "Top-level sections inside one page or card.",
              ],
              note: "Default orientation.",
            },
            {
              label: "Vertical",
              cells: [
                <span key="sp" className="flex flex-col gap-1">
                  <span className="border-2 border-ink bg-accent px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-accent-ink">
                    All events
                  </span>
                  <span className="border-2 border-ink bg-surface px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-fg">
                    Usage
                  </span>
                </span>,
                <code key="api" className="font-mono text-[11px] text-fg">
                  orientation=&quot;vertical&quot;
                </code>,
                "Settings-style categories with a persistent side rail on desktop.",
              ],
              note: "Stacks below the md breakpoint.",
            },
            {
              label: "Counted",
              cells: [
                <span key="sp" className="inline-flex h-8 items-center gap-1 border-2 border-ink bg-surface px-2 font-mono text-[10px] font-bold uppercase text-fg">
                  Billing <span className="border border-ink bg-muted px-1">8</span>
                </span>,
                <code key="api" className="font-mono text-[11px] text-fg">
                  items[].count
                </code>,
                "Queues and logs where the count itself is useful context.",
              ],
              note: "Omit counts for static documentation tabs.",
            },
            {
              label: "Controlled",
              cells: [
                <span key="sp" className="font-mono text-[10px] font-bold uppercase text-fg">
                  value + onChange
                </span>,
                <code key="api" className="font-mono text-[11px] text-fg">
                  idPrefix for stable ids
                </code>,
                "Whenever tab state drives URL params or parent layout.",
              ],
              note: "Prefix ids when multiple tablists share a page.",
            },
          ]}
        />
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 06 · Modals                                                                */
/* -------------------------------------------------------------------------- */

type ModalSize = "sm" | "md" | "lg";

export function ModalsSection() {
  const { toast } = useAppState();
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<ModalSize>("md");

  const openWith = (next: ModalSize) => {
    setSize(next);
    setOpen(true);
  };

  const close = () => setOpen(false);

  return (
    <>
      <DesignSystemSection
        slug="modals"
        index={6}
        name="Modals"
        summary="Centred dialogs with focus trap, Esc and scrim dismissal, body scroll lock and focus restore."
        anatomy={
          <div className="flex flex-col gap-4">
            <DemoPanel title="Live anatomy · open a real modal and tab through the controls">
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="primary"
                  onClick={() => openWith("md")}
                  leftIcon={<Layers size={16} strokeWidth={2.5} aria-hidden="true" />}
                >
                  Open modal
                </Button>
                <span className="font-mono text-[11px] text-soft">Focus moves to close, Tab cycles inside, Esc closes.</span>
              </div>
            </DemoPanel>
            <ol className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
              <AnatomyCallout index={1} title="Dialog semantics">
                The panel has <code className="font-bold">role=&quot;dialog&quot;</code>,{" "}
                <code className="font-bold">aria-modal=&quot;true&quot;</code>, and aria-labelledby pointing at the
                visible title. An optional description is wired through aria-describedby.
              </AnatomyCallout>
              <AnatomyCallout index={2} title="Scrim and zero blur">
                The backdrop uses <code className="font-bold">bg-scrim</code>, a solid ink mix. There is no blur, glow
                or translucency beyond the token-defined scrim.
              </AnatomyCallout>
              <AnatomyCallout index={3} title="Focus trap and initial focus">
                Focus lands on the close control (data-autofocus). Tab and Shift+Tab cycle inside the panel; focus
                returns to the trigger when the dialog closes.
              </AnatomyCallout>
              <AnatomyCallout index={4} title="Dismissal">
                Esc and a scrim click call onClose. While open, body scrolling is locked so the background does not
                drift behind the panel.
              </AnatomyCallout>
              <AnatomyCallout index={5} title="Footer actions">
                Footer sits on a muted band with a 3px top border and right-aligned buttons: secondary cancel first,
                decisive action last.
              </AnatomyCallout>
              <AnatomyCallout index={6} title="One overlay at a time">
                Never nest a modal inside a drawer or open two dialogs together. Close the current overlay before
                opening the next one.
              </AnatomyCallout>
            </ol>
          </div>
        }
        variants={
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <SpecimenTile label="Small · 420px" note="Confirmations with a short sentence">
              <Button variant="secondary" onClick={() => openWith("sm")}>
                Open small modal
              </Button>
            </SpecimenTile>
            <SpecimenTile label="Medium · 560px" note="Default for forms and previews">
              <Button variant="primary" onClick={() => openWith("md")}>
                Open medium modal
              </Button>
            </SpecimenTile>
            <SpecimenTile label="Large · 720px" note="Long-form payloads and multi-field forms">
              <Button variant="secondary" onClick={() => openWith("lg")}>
                Open large modal
              </Button>
            </SpecimenTile>
          </div>
        }
        sizes={
          <div className="flex flex-col gap-3">
            <TableWrap label="Modal size scale" tableClassName="min-w-[520px]">
              <THead>
                <tr>
                  <TH>Size</TH>
                  <TH>Max width (sm+)</TH>
                  <TH>Header</TH>
                  <TH>Typical content</TH>
                </tr>
              </THead>
              <TBody>
                <TR>
                  <TD><span className="font-mono text-xs font-bold text-fg">sm</span></TD>
                  <TD><span className="font-mono text-xs text-fg">420px</span></TD>
                  <TD><span className="text-xs text-sub">p-4 sm:p-5 · 3px bottom border</span></TD>
                  <TD><span className="text-xs text-sub">Single confirm, destructive guard, short notice</span></TD>
                </TR>
                <TR>
                  <TD><span className="font-mono text-xs font-bold text-fg">md</span></TD>
                  <TD><span className="font-mono text-xs text-fg">560px</span></TD>
                  <TD><span className="text-xs text-sub">p-4 sm:p-5 · 3px bottom border</span></TD>
                  <TD><span className="text-xs text-sub">Invite member, new invoice, request changes</span></TD>
                </TR>
                <TR>
                  <TD><span className="font-mono text-xs font-bold text-fg">lg</span></TD>
                  <TD><span className="font-mono text-xs text-fg">720px</span></TD>
                  <TD><span className="text-xs text-sub">p-4 sm:p-5 · 3px bottom border</span></TD>
                  <TD><span className="text-xs text-sub">Test payload with JSON, multi-column review</span></TD>
                </TR>
              </TBody>
            </TableWrap>
            <SnippetHint>
              On phones the panel anchors to the bottom edge (items-end) and can grow to 92vh. From sm upward it
              centres with 24px padding and an 8px hard shadow.
            </SnippetHint>
          </div>
        }
        states={
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SpecimenTile label="Open" note="Visible dialog, scrim active, body scroll locked">
              <Button variant="primary" onClick={() => openWith("md")}>
                Preview open state
              </Button>
            </SpecimenTile>
            <SpecimenTile label="Closed" note="Renders nothing; trigger keeps focus">
              <span className="font-mono text-[11px] text-sub">open=&#123;false&#125; → null</span>
            </SpecimenTile>
            <SpecimenTile label="Focus first" note="Close IconButton receives data-autofocus">
              <span className="inline-flex size-8 items-center justify-center border-2 border-ink bg-surface text-fg outline-3 outline-offset-2 outline-accent">
                <X size={16} strokeWidth={2.5} aria-hidden="true" />
              </span>
            </SpecimenTile>
            <SpecimenTile label="Long body" note="Body scrolls inside the panel; header and footer stay fixed">
              <span className="font-mono text-[11px] text-sub">max-h-[92vh] sm:max-h-[88vh]</span>
            </SpecimenTile>
          </div>
        }
        matrix={
          <MatrixTable
            caption="Modal pattern matrix"
            columns={["Specimen", "Footer recipe", "Use when"]}
            rows={[
              {
                label: "Confirm",
                cells: [
                  <Badge key="b" tone="coral">
                    Delete draft
                  </Badge>,
                  <code key="c" className="font-mono text-[11px] text-fg">
                    Cancel + danger
                  </code>,
                  "Irreversible actions with a plain-language consequence sentence.",
                ],
                note: "Danger uses coral fill with ink text.",
              },
              {
                label: "Edit",
                cells: [
                  <Badge key="b" tone="accent">
                    Create invoice
                  </Badge>,
                  <code key="c" className="font-mono text-[11px] text-fg">
                    Cancel + primary
                  </code>,
                  "Short forms that validate inline before committing to state.",
                ],
                note: "Primary action sits last in the footer.",
              },
              {
                label: "Informational",
                cells: [
                  <Badge key="b" tone="cyan">
                    Test payload
                  </Badge>,
                  <code key="c" className="font-mono text-[11px] text-fg">
                    Close + secondary + primary
                  </code>,
                  "Payload preview with copy and a simulated send action.",
                ],
                note: "Mock behavior is labelled in the description.",
              },
            ]}
          />
        }
      />

      <Modal
        open={open}
        onClose={close}
        size={size}
        title="Archive deliverable"
        description="Archived deliverables stay in the audit log but leave the client review queue. This demo action never sends a network request."
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                close();
                toast({
                  title: "Demo action complete",
                  description: "No deliverable was archived — this modal demonstrates overlay behavior only.",
                  tone: "info",
                });
              }}
            >
              Archive deliverable
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-relaxed text-sub">
            The Clinician Handoff Summary for Kestrel Health would be hidden from the approval queue while its full
            history remains inspectable in the audit log.
          </p>
          <div className="border-2 border-ink bg-muted p-3 font-mono text-[11px] leading-relaxed text-sub">
            <p>
              <span className="font-bold text-fg">Size:</span> {size} ·{" "}
              {size === "sm" ? "420px" : size === "md" ? "560px" : "720px"}
            </p>
            <p>
              <span className="font-bold text-fg">Focus:</span> trapped inside dialog · Esc closes
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 07 · Drawers                                                               */
/* -------------------------------------------------------------------------- */

export function DrawersSection() {
  const { toast } = useAppState();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <DesignSystemSection
        slug="drawers"
        index={7}
        name="Drawers"
        summary="Right-anchored sheets for inspection and editing without leaving the page, with focus trap and hard left border."
        anatomy={
          <div className="flex flex-col gap-4">
            <DemoPanel title="Live anatomy · slide-in preview sheet">
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="primary"
                  onClick={() => setOpen(true)}
                  leftIcon={<PanelRight size={16} strokeWidth={2.5} aria-hidden="true" />}
                >
                  Open drawer
                </Button>
                <span className="font-mono text-[11px] text-soft">Full width on phones · 480px on sm and up.</span>
              </div>
            </DemoPanel>
            <ol className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
              <AnatomyCallout index={1} title="Edge-anchored sheet">
                The drawer pins to the right edge with{" "}
                <code className="font-bold">border-l-[3px] border-ink</code> and an 8px hard shadow. The left border is
                heavier than card borders to separate it from the page.
              </AnatomyCallout>
              <AnatomyCallout index={2} title="Header with eyebrow">
                An optional mono eyebrow gives context (client · project) above the display title. The close
                IconButton receives initial focus.
              </AnatomyCallout>
              <AnatomyCallout index={3} title="Scrollable body">
                Header and footer stay fixed while the body scrolls independently, so long payloads or prompts never
                push actions off-screen.
              </AnatomyCallout>
              <AnatomyCallout index={4} title="Footer actions">
                The footer uses the same muted band as Modal. Use secondary Close first and one decisive action last.
              </AnatomyCallout>
              <AnatomyCallout index={5} title="When to prefer a drawer">
                Use a drawer when the user should keep the underlying list in view — inspecting a vault prompt,
                audit payload or deliverable detail.
              </AnatomyCallout>
              <AnatomyCallout index={6} title="Shared overlay rules">
                Drawer and Modal share the focus trap and scrim behavior. Only one overlay may be open at a time.
              </AnatomyCallout>
            </ol>
          </div>
        }
        variants={
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SpecimenTile label="Inspection drawer" note="Read-only detail with a close action">
              <Button variant="secondary" onClick={() => setOpen(true)}>
                Preview vault prompt
              </Button>
            </SpecimenTile>
            <SpecimenTile label="Edit drawer" note="Close + primary Save in the footer">
              <span className="flex h-10 items-center border-2 border-ink bg-muted px-3 font-mono text-[11px] font-bold uppercase tracking-wide text-fg">
                Footer: Close · Save changes
              </span>
            </SpecimenTile>
            <SpecimenTile label="With eyebrow" note="Client · project context above the title">
              <Badge tone="cyan">Kestrel Health · Intake triage</Badge>
            </SpecimenTile>
            <SpecimenTile label="Without eyebrow" note="Title alone when context is obvious">
              <Badge tone="outline">Audit payload</Badge>
            </SpecimenTile>
          </div>
        }
        sizes={
          <div className="flex flex-col gap-3">
            <TableWrap label="Drawer width scale" tableClassName="min-w-[500px]">
              <THead>
                <tr>
                  <TH>Breakpoint</TH>
                  <TH>Width</TH>
                  <TH>Header padding</TH>
                  <TH>Behavior</TH>
                </tr>
              </THead>
              <TBody>
                <TR>
                  <TD><span className="font-mono text-xs font-bold text-fg">&lt; 640px</span></TD>
                  <TD><span className="font-mono text-xs text-fg">w-full</span></TD>
                  <TD><span className="text-xs text-sub">p-4</span></TD>
                  <TD><span className="text-xs text-sub">Covers the viewport edge-to-edge from the right</span></TD>
                </TR>
                <TR>
                  <TD><span className="font-mono text-xs font-bold text-fg">≥ 640px</span></TD>
                  <TD><span className="font-mono text-xs text-fg">w-[480px] max-w-full</span></TD>
                  <TD><span className="text-xs text-sub">p-5</span></TD>
                  <TD><span className="text-xs text-sub">Docked sheet with scrim visible on the left</span></TD>
                </TR>
              </TBody>
            </TableWrap>
            <SnippetHint>
              Drawer widths are intentionally fixed: wide enough for JSON payloads and prompt bodies at 480px, narrow
              enough that the dimmed parent list remains a visible landmark.
            </SnippetHint>
          </div>
        }
        states={
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SpecimenTile label="Open" note="Scrim rendered, focus trapped, body scroll locked">
              <Button variant="primary" onClick={() => setOpen(true)}>
                Preview open state
              </Button>
            </SpecimenTile>
            <SpecimenTile label="Closed" note="Unmounted; trigger focus restored">
              <span className="font-mono text-[11px] text-sub">open=&#123;false&#125; → null</span>
            </SpecimenTile>
            <SpecimenTile label="Header band" note="3px bottom border on surface">
              <span className="block w-full border-b-[3px] border-ink bg-surface px-3 py-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Kestrel Health</span>
                <span className="block font-display text-sm font-black uppercase text-fg">Handoff Summary</span>
              </span>
            </SpecimenTile>
            <SpecimenTile label="Footer band" note="3px top border on muted fill">
              <span className="flex w-full items-center justify-end gap-2 border-t-[3px] border-ink bg-muted px-3 py-2">
                <span className="border-2 border-ink bg-surface px-2 py-1 font-mono text-[10px] font-bold uppercase text-fg">
                  Close
                </span>
                <span className="border-2 border-ink bg-accent px-2 py-1 font-mono text-[10px] font-bold uppercase text-accent-ink">
                  Copy
                </span>
              </span>
            </SpecimenTile>
          </div>
        }
        matrix={
          <MatrixTable
            caption="Overlay choice matrix"
            columns={["Specimen", "Component", "Use when"]}
            rows={[
              {
                label: "Focused task",
                cells: [
                  <span key="s" className="inline-flex items-center gap-1.5 border-2 border-ink bg-accent px-2 py-1 font-mono text-[10px] font-bold uppercase text-accent-ink">
                    <Layers size={12} strokeWidth={2.5} aria-hidden="true" /> Modal
                  </span>,
                  <code key="c" className="font-mono text-[11px] text-fg">
                    Modal
                  </code>,
                  "Short confirmation or form that blocks the rest of the page.",
                ],
                note: "Centred with scrim behind.",
              },
              {
                label: "Side inspection",
                cells: [
                  <span key="s" className="inline-flex items-center gap-1.5 border-2 border-ink bg-cyan px-2 py-1 font-mono text-[10px] font-bold uppercase text-accent-ink">
                    <PanelRight size={12} strokeWidth={2.5} aria-hidden="true" /> Drawer
                  </span>,
                  <code key="c" className="font-mono text-[11px] text-fg">
                    Drawer
                  </code>,
                  "Payloads, prompts and previews where the parent list stays relevant.",
                ],
                note: "Right side, 480px on desktop.",
              },
            ]}
          />
        }
      />

      <Drawer
        open={open}
        onClose={close}
        eyebrow="Kestrel Health · Intake triage"
        title="Clinician Handoff Summary"
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Close
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                toast({
                  title: "Demo preview approved",
                  description: "Drawer actions mirror the approval screen; nothing changed in workspace state.",
                  tone: "success",
                });
                close();
              }}
            >
              Approve preview
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed text-sub">
            The handoff summary condenses a nine-minute intake conversation into a scannable brief for the receiving
            clinician, flagging medication changes and unanswered questions.
          </p>
          <div className="border-2 border-ink bg-muted p-3.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Version history</p>
            <ul className="mt-2 flex flex-col gap-2 text-xs text-sub">
              <li className="flex items-center justify-between gap-3 border-b-2 border-ink-subtle pb-2">
                <span className="font-bold text-fg">v3 · added red-flag escalation note</span>
                <span className="font-mono text-[10px] text-soft">2d ago</span>
              </li>
              <li className="flex items-center justify-between gap-3 border-b-2 border-ink-subtle pb-2">
                <span className="font-bold text-fg">v2 · tightened medication table</span>
                <span className="font-mono text-[10px] text-soft">4d ago</span>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span className="font-bold text-fg">v1 · first internal draft</span>
                <span className="font-mono text-[10px] text-soft">6d ago</span>
              </li>
            </ul>
          </div>
          <div className="border-2 border-ink bg-bg p-3.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Reviewer checklist</p>
            <ul className="mt-2 flex flex-col gap-2 text-xs text-sub">
              <li className="flex items-start gap-2">
                <Check size={14} strokeWidth={3} className="mt-0.5 shrink-0 text-fg" aria-hidden="true" />
                Escalation criteria match the clinic policy excerpt.
              </li>
              <li className="flex items-start gap-2">
                <Check size={14} strokeWidth={3} className="mt-0.5 shrink-0 text-fg" aria-hidden="true" />
                No patient identifiers appear in the sample output.
              </li>
            </ul>
          </div>
        </div>
      </Drawer>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 08 · Tables                                                                */
/* -------------------------------------------------------------------------- */

type InvoiceSortKey = "number" | "client" | "amount" | "due";

function invoiceStatusTone(status: string): "emerald" | "cyan" | "coral" | "amber" | "neutral" {
  if (status === "paid") return "emerald";
  if (status === "sent") return "cyan";
  if (status === "overdue") return "coral";
  if (status === "draft") return "neutral";
  return "amber";
}

export function TablesSection() {
  const [sortKey, setSortKey] = useState<InvoiceSortKey>("due");
  const [direction, setDirection] = useState<"asc" | "desc">("asc");

  const rows = useMemo(
    () =>
      seedInvoices.slice(0, 6).map((invoice) => ({
        id: invoice.id,
        number: invoice.number,
        client: getClientName(invoice.clientId),
        status: invoice.status,
        amount: getInvoiceTotal(invoice),
        due: invoice.dueDate,
      })),
    [],
  );

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const left = a[sortKey];
      const right = b[sortKey];
      const compare =
        typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left).localeCompare(String(right));
      return direction === "asc" ? compare : -compare;
    });
    return copy;
  }, [rows, sortKey, direction]);

  const toggleSort = (key: InvoiceSortKey) => {
    if (key === sortKey) {
      setDirection((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setDirection("asc");
    }
  };

  return (
    <DesignSystemSection
      slug="tables"
      index={8}
      name="Tables"
      summary="Bordered scroll wrappers, sticky muted headers, sortable columns and mono numerics for invoice and usage ledgers."
      anatomy={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Live anatomy · sortable invoice ledger">
            <TableWrap label="Design system sortable invoice example" tableClassName="min-w-[640px]">
              <THead>
                <tr>
                  <SortableTH
                    active={sortKey === "number"}
                    direction={direction}
                    onToggle={() => toggleSort("number")}
                  >
                    Invoice
                  </SortableTH>
                  <SortableTH
                    active={sortKey === "client"}
                    direction={direction}
                    onToggle={() => toggleSort("client")}
                  >
                    Client
                  </SortableTH>
                  <SortableTH
                    active={sortKey === "due"}
                    direction={direction}
                    onToggle={() => toggleSort("due")}
                  >
                    Due date
                  </SortableTH>
                  <SortableTH
                    active={sortKey === "amount"}
                    direction={direction}
                    onToggle={() => toggleSort("amount")}
                    align="right"
                  >
                    Amount
                  </SortableTH>
                  <TH align="right">Status</TH>
                </tr>
              </THead>
              <TBody>
                {sorted.map((row) => (
                  <TR key={row.id}>
                    <TD>
                      <span className="font-mono text-xs font-bold text-fg">{row.number}</span>
                    </TD>
                    <TD>
                      <span className="text-sm text-fg">{row.client}</span>
                    </TD>
                    <TD>
                      <span className="font-mono text-xs text-sub">{formatDate(row.due)}</span>
                    </TD>
                    <TD align="right">
                      <span className="font-mono text-xs font-bold text-fg">{formatUsd(row.amount)}</span>
                    </TD>
                    <TD align="right">
                      <Badge tone={invoiceStatusTone(row.status)}>{row.status}</Badge>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </TableWrap>
          </DemoPanel>
          <ol className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            <AnatomyCallout index={1} title="Scroll wrapper">
              TableWrap owns the 2px border, surface fill, hard shadow and horizontal scroll region. Wide ledgers scroll
              inside the card rather than widening the page on phones.
            </AnatomyCallout>
            <AnatomyCallout index={2} title="Accessible name">
              The wrapper requires a label that becomes the table aria-label. The visible heading can complement it
              but is not required by the primitive.
            </AnatomyCallout>
            <AnatomyCallout index={3} title="Sticky muted header">
              THead is sticky with a muted fill and 2px ink bottom border. Header cells use 11px mono uppercase
              tracking with explicit column scope.
            </AnatomyCallout>
            <AnatomyCallout index={4} title="Sortable headers">
              SortableTH renders a real button inside the th, sets aria-sort on the column and flips the arrow icon.
              Inactive columns show a muted up/down glyph.
            </AnatomyCallout>
            <AnatomyCallout index={5} title="Mono numerics">
              Amounts, IDs, timestamps and percentages use font-mono and right alignment; status labels stay in
              badges so color is never the only signal.
            </AnatomyCallout>
            <AnatomyCallout index={6} title="Row model">
              TBody draws subtle dividers (ink-subtle). TR accepts an optional onClick for row selection, pairing with
              hover:bg-muted.
            </AnatomyCallout>
          </ol>
        </div>
      }
      variants={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Dashboard summary table · right-aligned numerics">
            <TableWrap label="Usage summary by client" tableClassName="min-w-[440px]">
              <THead>
                <tr>
                  <TH>Client</TH>
                  <TH align="right">Active projects</TH>
                  <TH align="right">Open approvals</TH>
                </tr>
              </THead>
              <TBody>
                {referenceData.clients.map((client, index) => (
                  <TR key={client.id}>
                    <TD>
                      <span className="inline-flex items-center gap-2 text-sm font-bold text-fg">
                        <span
                          aria-hidden="true"
                          className={
                            index === 0
                              ? "inline-block size-2.5 border border-ink bg-cyan"
                              : index === 1
                                ? "inline-block size-2.5 border border-ink bg-accent"
                                : "inline-block size-2.5 border border-ink bg-amber"
                          }
                        />
                        {client.name}
                      </span>
                    </TD>
                    <TD align="right">
                      <span className="font-mono text-xs font-bold text-fg">{2 + (index % 2)}</span>
                    </TD>
                    <TD align="right">
                      <span className="font-mono text-xs text-sub">{1 + index}</span>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </TableWrap>
          </DemoPanel>
          <SnippetHint>
            Zebra striping is intentionally absent: 2px ink dividers and muted headers provide structure without
            lowering text contrast in either theme.
          </SnippetHint>
        </div>
      }
      sizes={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Compact container · narrow two-column view">
            <div className="max-w-sm">
              <TableWrap label="Compact approval counts" tableClassName="min-w-[280px]">
                <THead>
                  <tr>
                    <TH>Queue</TH>
                    <TH align="right">Count</TH>
                  </tr>
                </THead>
                <TBody>
                  <TR>
                    <TD><span className="text-xs text-fg">Pending review</span></TD>
                    <TD align="right"><span className="font-mono text-xs font-bold text-fg">3</span></TD>
                  </TR>
                  <TR>
                    <TD><span className="text-xs text-fg">Changes requested</span></TD>
                    <TD align="right"><span className="font-mono text-xs font-bold text-fg">1</span></TD>
                  </TR>
                  <TR>
                    <TD><span className="text-xs text-fg">Approved this month</span></TD>
                    <TD align="right"><span className="font-mono text-xs font-bold text-fg">9</span></TD>
                  </TR>
                </TBody>
              </TableWrap>
            </div>
          </DemoPanel>
          <DemoPanel title="Wide container · horizontal scroll demonstration">
            <TableWrap label="Wide usage ledger with horizontal scroll" tableClassName="min-w-[860px]">
              <THead>
                <tr>
                  <TH>Run</TH>
                  <TH>Model</TH>
                  <TH>Client</TH>
                  <TH align="right">Input</TH>
                  <TH align="right">Cached</TH>
                  <TH align="right">Output</TH>
                  <TH align="right">Cost</TH>
                  <TH>Status</TH>
                </tr>
              </THead>
              <TBody>
                {referenceData.usageEvents.slice(0, 4).map((event) => (
                  <TR key={event.id}>
                    <TD><span className="font-mono text-[11px] font-bold text-fg">{event.id}</span></TD>
                    <TD><span className="text-xs text-fg">{event.model}</span></TD>
                    <TD><span className="text-xs text-sub">{getClientName(event.clientId)}</span></TD>
                    <TD align="right"><span className="font-mono text-[11px] text-fg">{formatNumber(event.inputTokens)}</span></TD>
                    <TD align="right"><span className="font-mono text-[11px] text-sub">{formatNumber(event.cachedInputTokens)}</span></TD>
                    <TD align="right"><span className="font-mono text-[11px] text-sub">{formatNumber(event.outputTokens)}</span></TD>
                    <TD align="right"><span className="font-mono text-[11px] font-bold text-fg">{formatUsd(event.costUsd)}</span></TD>
                    <TD>
                      <Badge tone={event.status === "success" ? "emerald" : event.status === "error" ? "coral" : "amber"}>
                        {event.status}
                      </Badge>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </TableWrap>
          </DemoPanel>
          <SnippetHint>
            Set tableClassName=&quot;min-w-[...]&quot; to define the width at which horizontal scrolling begins.
            Keep the scroll region inside TableWrap so headers stay attached to their columns.
          </SnippetHint>
        </div>
      }
      states={
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          <SpecimenTile label="Default header" note="Muted fill · 2px ink bottom border · 11px mono uppercase">
            <span className="flex w-full border-2 border-ink bg-muted px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-fg">
              Invoice
            </span>
          </SpecimenTile>
          <SpecimenTile label="Sorted ascending" note="aria-sort=ascending · up arrow icon">
            <span className="inline-flex items-center gap-1.5 border-2 border-ink bg-muted px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-fg">
              Amount <span aria-hidden="true">↑</span>
            </span>
          </SpecimenTile>
          <SpecimenTile label="Sorted descending" note="aria-sort=descending · down arrow icon">
            <span className="inline-flex items-center gap-1.5 border-2 border-ink bg-muted px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-fg">
              Amount <span aria-hidden="true">↓</span>
            </span>
          </SpecimenTile>
          <SpecimenTile label="Unsorted" note="aria-sort=none · muted up/down glyph">
            <span className="inline-flex items-center gap-1.5 border-2 border-ink bg-muted px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-fg">
              Client <span aria-hidden="true" className="text-soft">↕</span>
            </span>
          </SpecimenTile>
          <SpecimenTile label="Hoverable row" note="hover:bg-muted when TR receives onClick">
            <span className="flex w-full items-center justify-between border-2 border-ink bg-muted px-3 py-2 text-xs text-fg">
              <span>INV-2026-018 · Kestrel Health</span>
              <span className="font-mono text-[11px] font-bold">$5,300.00</span>
            </span>
          </SpecimenTile>
          <SpecimenTile label="Empty table body" note="Render one full-width cell row explaining the empty filter">
            <TableWrap label="Empty table state example" tableClassName="min-w-[240px]">
              <THead>
                <tr>
                  <TH>Invoice</TH>
                  <TH align="right">Status</TH>
                </tr>
              </THead>
              <TBody>
                <TR>
                  <TD colSpan={2}>
                    <span className="block py-1 text-center text-xs text-sub">
                      No invoices match this filter. Clear the search to see all rows.
                    </span>
                  </TD>
                </TR>
              </TBody>
            </TableWrap>
          </SpecimenTile>
        </div>
      }
      matrix={
        <MatrixTable
          caption="Table composition matrix"
          columns={["Specimen", "Primitive", "Use when"]}
          rows={[
            {
              label: "Ledger",
              cells: [
                <Badge key="b" tone="accent">
                  Sortable headers
                </Badge>,
                <code key="c" className="font-mono text-[11px] text-fg">
                  SortableTH + THead
                </code>,
                "Invoices, usage events and audit tables with sortable numeric or date columns.",
              ],
              note: "State drives aria-sort and the arrow direction.",
            },
            {
              label: "Static summary",
              cells: [
                <Badge key="b" tone="cyan">
                  Plain headers
                </Badge>,
                <code key="c" className="font-mono text-[11px] text-fg">
                  TH + scope=&quot;col&quot;
                </code>,
                "Short read-only summaries without sorting.",
              ],
              note: "Right-align numeric columns.",
            },
            {
              label: "Selectable row",
              cells: [
                <Badge key="b" tone="amber">
                  Row click
                </Badge>,
                <code key="c" className="font-mono text-[11px] text-fg">
                  TR onClick
                </code>,
                "Queues where selecting a row opens a related detail panel.",
              ],
              note: "Ensure an equivalent keyboard action exists nearby.",
            },
            {
              label: "Empty filter",
              cells: [
                <Badge key="b" tone="neutral">
                  1 full-width cell
                </Badge>,
                <code key="c" className="font-mono text-[11px] text-fg">
                  colSpan
                </code>,
                "Filtered ledger with zero matching rows.",
              ],
              note: "Explain how to reset the filter.",
            },
          ]}
        />
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 09 · Toasts                                                                */
/* -------------------------------------------------------------------------- */

export function ToastsSection() {
  const { toast } = useAppState();

  const specimens: Array<{
    tone: "success" | "error" | "warning" | "info";
    label: string;
    title: string;
    body: string;
    tileClass: string;
  }> = [
    {
      tone: "success",
      label: "Success",
      title: "Branding saved",
      body: "Workspace name and accent persisted in this browser.",
      tileClass: "bg-emerald text-accent-ink",
    },
    {
      tone: "error",
      label: "Error",
      title: "Clipboard unavailable",
      body: "Select the value manually and copy it.",
      tileClass: "bg-coral text-accent-ink",
    },
    {
      tone: "warning",
      label: "Warning",
      title: "Quota running low",
      body: "December usage crossed 75% of the 2.5M token quota.",
      tileClass: "bg-amber text-accent-ink",
    },
    {
      tone: "info",
      label: "Info",
      title: "Demo action complete",
      body: "No network request was made.",
      tileClass: "bg-cyan text-accent-ink",
    },
  ];

  return (
    <DesignSystemSection
      slug="toasts"
      index={9}
      name="Toasts"
      summary="Global polite notifications with tone tiles, title and description, dismissal and a 3.8-second auto timeout."
      anatomy={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Live anatomy · trigger a real toast from the provider">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                leftIcon={<Sparkles size={16} strokeWidth={2.5} aria-hidden="true" />}
                onClick={() =>
                  toast({
                    title: "Branding saved",
                    description: "Workspace name and accent persisted in this browser.",
                    tone: "success",
                  })
                }
              >
                Show success toast
              </Button>
              <span className="font-mono text-[11px] text-soft">
                Toasts appear bottom-right and announce through role=&quot;status&quot;.
              </span>
            </div>
          </DemoPanel>
          <ol className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            <AnatomyCallout index={1} title="Polite live region">
              ToastProvider renders one persistent container with{" "}
              <code className="font-bold">role=&quot;status&quot;</code> and{" "}
              <code className="font-bold">aria-live=&quot;polite&quot;</code>, so new toasts are announced without
              interrupting the current task.
            </AnatomyCallout>
            <AnatomyCallout index={2} title="Tone tile">
              A square 2px-bordered icon tile carries the tone fill and ink icon: emerald check, coral alert, amber
              warning or cyan info.
            </AnatomyCallout>
            <AnatomyCallout index={3} title="Title and description">
              The title is bold and short; the description adds one sentence of context, such as what was persisted or
              what to do after a failure.
            </AnatomyCallout>
            <AnatomyCallout index={4} title="Dismissal and timeout">
              Each toast has an explicit close control and auto-dismisses after 3.8 seconds. Hovering pauses nothing —
              the close button is always available for anything longer.
            </AnatomyCallout>
            <AnatomyCallout index={5} title="Stacking">
              New toasts push older ones upward in a column capped to the viewport width. Only one overlay may be open,
              but toasts sit below overlays at z-[90].
            </AnatomyCallout>
            <AnatomyCallout index={6} title="When to use">
              Confirm mutations, report clipboard failures and flag simulated behavior. Never use toasts as the only
              place required information appears.
            </AnatomyCallout>
          </ol>
        </div>
      }
      variants={
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {specimens.map((specimen) => (
            <SpecimenTile key={specimen.tone} label={`tone=${specimen.tone}`} note={specimen.body}>
              <Button
                variant="secondary"
                onClick={() =>
                  toast({
                    title: specimen.title,
                    description: specimen.body,
                    tone: specimen.tone,
                  })
                }
              >
                Trigger {specimen.label.toLowerCase()}
              </Button>
            </SpecimenTile>
          ))}
        </div>
      }
      sizes={
        <div className="flex flex-col gap-3">
          <DemoPanel title="Viewport behavior">
            <TableWrap label="Toast layout by viewport" tableClassName="min-w-[520px]">
              <THead>
                <tr>
                  <TH>Viewport</TH>
                  <TH>Stack width</TH>
                  <TH>Placement</TH>
                  <TH>Notes</TH>
                </tr>
              </THead>
              <TBody>
                <TR>
                  <TD><span className="font-mono text-xs font-bold text-fg">&lt; 640px</span></TD>
                  <TD><span className="font-mono text-xs text-fg">calc(100vw - 2rem)</span></TD>
                  <TD><span className="text-xs text-sub">Bottom, inset 1rem</span></TD>
                  <TD><span className="text-xs text-sub">Never overlaps the mobile nav trigger permanently</span></TD>
                </TR>
                <TR>
                  <TD><span className="font-mono text-xs font-bold text-fg">≥ 640px</span></TD>
                  <TD><span className="font-mono text-xs text-fg">380px</span></TD>
                  <TD><span className="text-xs text-sub">Bottom-right, inset 1.5rem</span></TD>
                  <TD><span className="text-xs text-sub">Clear of the sidebar and topbar controls</span></TD>
                </TR>
              </TBody>
            </TableWrap>
          </DemoPanel>
          <SnippetHint>
            Keep titles under about 32 characters and descriptions to a single sentence so toasts remain scannable
            before their 3.8-second timeout.
          </SnippetHint>
        </div>
      }
      states={
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {specimens.map((specimen) => (
            <div key={specimen.tone} className="flex items-start gap-3 border-2 border-ink bg-surface p-4 shadow-brutal-md">
              <span
                aria-hidden="true"
                className={`flex size-9 shrink-0 items-center justify-center border-2 border-ink ${specimen.tileClass}`}
              >
                {specimen.tone === "success" ? <Check size={16} strokeWidth={3} /> : null}
                {specimen.tone === "error" ? <X size={16} strokeWidth={3} /> : null}
                {specimen.tone === "warning" ? <TriangleAlert size={16} strokeWidth={2.5} /> : null}
                {specimen.tone === "info" ? <Info size={16} strokeWidth={2.5} /> : null}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold leading-snug text-fg">{specimen.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-sub">{specimen.body}</p>
              </div>
              <span className="inline-flex size-8 shrink-0 items-center justify-center border-2 border-ink bg-surface text-fg">
                <X size={14} strokeWidth={2.5} aria-hidden="true" />
              </span>
            </div>
          ))}
        </div>
      }
      matrix={
        <MatrixTable
          caption="Toast tone matrix"
          columns={["Tone", "Tile fill", "Use for"]}
          rows={specimens.map((specimen) => ({
            label: specimen.label,
            cells: [
              <Badge key="b" tone={specimen.tone === "warning" ? "amber" : specimen.tone === "success" ? "emerald" : specimen.tone === "error" ? "coral" : "cyan"}>
                {specimen.tone}
              </Badge>,
              <code key="c" className="font-mono text-[11px] text-fg">
                {specimen.tileClass}
              </code>,
              specimen.title + " — " + specimen.body,
            ],
            note: "Ink text on every tone fill.",
          }))}
        />
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 10 · Sliders                                                               */
/* -------------------------------------------------------------------------- */

export function SlidersSection() {
  const [threshold, setThreshold] = useState(80);
  const [quota, setQuota] = useState(48);
  const [stepSlider, setStepSlider] = useState(5);
  const [stateSlider, setStateSlider] = useState(40);

  const tone: ProgressTone = threshold > 90 ? "coral" : threshold > 75 ? "amber" : "accent";
  const quotaTone: ProgressTone = quota > 85 ? "coral" : quota > 65 ? "amber" : "emerald";

  return (
    <DesignSystemSection
      slug="sliders"
      index={10}
      name="Sliders"
      summary="Square range inputs, live value chips, token-toned progress meters and numeric steppers for thresholds and quota previews."
      anatomy={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Live anatomy · quota alert threshold slider and derived progress tone">
            <div className="flex flex-col gap-5">
              <Slider
                id="ds-slider-threshold"
                label="Quota alert threshold"
                min={50}
                max={100}
                value={threshold}
                onValueChange={setThreshold}
                formatValue={(value) => formatPercent(value, 0)}
                hint="Tone shifts from accent to amber above 75% and coral above 90%. No alert is sent anywhere."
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
          </DemoPanel>
          <ol className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            <AnatomyCallout index={1} title="Visible label and value chip">
              Slider takes a required id and label. The current value renders in a bordered accent output chip tied to
              the input through htmlFor, alongside aria-valuetext on the range itself.
            </AnatomyCallout>
            <AnatomyCallout index={2} title="Native range input">
              The control is a real input[type=range] styled through the av-range class in tokens.css: square thumb,
              2px ink track and accent fill. Keyboard arrows, Page Up/Down, Home and End all work natively.
            </AnatomyCallout>
            <AnatomyCallout index={3} title="Hint wiring">
              Optional hint copy sits below the track and is linked through aria-describedby, so requirements like
              min and max are announced.
            </AnatomyCallout>
            <AnatomyCallout index={4} title="Progress meter">
              Progress is a separate presentational primitive with role=&quot;progressbar&quot;, aria-valuenow and
              aria-valuetext. Fill width is layout-only inline style; color comes from tone tokens.
            </AnatomyCallout>
            <AnatomyCallout index={5} title="Tone escalation">
              Accent for normal, amber for warnings and coral for critical. Pair the color with a numeric label so
              meaning never depends on hue.
            </AnatomyCallout>
            <AnatomyCallout index={6} title="Disabled state">
              Disabled sliders use the disabled token and muted track, are not focusable and never carry required
              information.
            </AnatomyCallout>
          </ol>
        </div>
      }
      variants={
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <DemoPanel title="Quota preview slider">
            <Slider
              id="ds-slider-quota"
              label="Quota used preview"
              min={0}
              max={100}
              value={quota}
              onValueChange={setQuota}
              formatValue={(value) => formatPercent(value, 0)}
              hint="Try 90% or higher to see the meter switch to coral."
            />
            <div className="mt-4">
              <Progress value={quota} label="Preview quota usage" tone={quotaTone} size="md" />
            </div>
          </DemoPanel>
          <DemoPanel title="Step increments">
            <Slider
              id="ds-slider-step"
              label="Retry budget"
              min={0}
              max={10}
              step={1}
              value={stepSlider}
              onValueChange={setStepSlider}
              formatValue={(value) => `${value} retries`}
              hint="Integer steps from 0 to 10."
            />
            <div className="mt-4 flex flex-wrap gap-1.5">
              {Array.from({ length: 11 }, (_, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  className={
                    index <= stepSlider
                      ? "inline-flex size-6 items-center justify-center border-2 border-ink bg-accent font-mono text-[10px] font-bold text-accent-ink"
                      : "inline-flex size-6 items-center justify-center border-2 border-ink bg-muted font-mono text-[10px] font-bold text-soft"
                  }
                >
                  {index}
                </span>
              ))}
            </div>
          </DemoPanel>
        </div>
      }
      sizes={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Progress heights · sm 10px / md 16px / lg 24px">
            <div className="flex flex-col gap-4">
              <div>
                <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wide text-soft">size=&quot;sm&quot;</p>
                <Progress value={42} label="Small progress example" tone="accent" size="sm" />
              </div>
              <div>
                <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wide text-soft">size=&quot;md&quot;</p>
                <Progress value={64} label="Medium progress example" tone="cyan" size="md" />
              </div>
              <div>
                <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wide text-soft">size=&quot;lg&quot;</p>
                <Progress value={86} label="Large progress example" tone="coral" size="lg" />
              </div>
            </div>
          </DemoPanel>
          <SnippetHint>
            Slider itself has a single comfortable track height sized for touch. Progress ships three heights so KPI
            cards, tables and hero quota meters can all use the same primitive.
          </SnippetHint>
        </div>
      }
      states={
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <SpecimenTile label="Default slider" note="Accent value chip · ink track">
              <div className="w-full">
                <Slider id="ds-state-default" label="Default" min={0} max={100} value={stateSlider} onValueChange={setStateSlider} formatValue={(value) => `${value}%`} />
              </div>
            </SpecimenTile>
            <SpecimenTile label="Disabled slider" note="Muted track, disabled chip, not focusable">
              <div className="w-full">
                <Slider id="ds-state-disabled" label="Disabled" min={0} max={100} value={25} onValueChange={setStateSlider} disabled formatValue={(value) => `${value}%`} />
              </div>
            </SpecimenTile>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <SpecimenTile label="Empty meter" note="0% · no fill border">
              <div className="w-full">
                <Progress value={0} label="Empty progress example" tone="accent" />
              </div>
            </SpecimenTile>
            <SpecimenTile label="Partial meter" note="Fill width via layout style only">
              <div className="w-full">
                <Progress value={52} label="Partial progress example" tone="amber" />
              </div>
            </SpecimenTile>
            <SpecimenTile label="Complete meter" note="100% · fill hairline border shows on right edge">
              <div className="w-full">
                <Progress value={100} label="Complete progress example" tone="emerald" />
              </div>
            </SpecimenTile>
          </div>
        </div>
      }
      matrix={
        <MatrixTable
          caption="Progress tone matrix"
          columns={["Tone", "Specimen", "Meaning"]}
          rows={[
            {
              label: "accent",
              cells: [
                <div key="s" className="w-36">
                  <Progress value={45} label="Accent tone example" tone="accent" />
                </div>,
                <span key="m" className="text-xs text-sub">Normal progress and primary highlights.</span>,
              ],
              note: "Resolves to the selected accent (lime, cyan or amber).",
            },
            {
              label: "cyan",
              cells: [
                <div key="s" className="w-36">
                  <Progress value={58} label="Cyan tone example" tone="cyan" />
                </div>,
                <span key="m" className="text-xs text-sub">Informational or neutral completion.</span>,
              ],
              note: "Matches cyan badges and chart series.",
            },
            {
              label: "emerald",
              cells: [
                <div key="s" className="w-36">
                  <Progress value={100} label="Emerald tone example" tone="emerald" />
                </div>,
                <span key="m" className="text-xs text-sub">Healthy, complete or paid.</span>,
              ],
              note: "Always pair with a numeric value.",
            },
            {
              label: "amber",
              cells: [
                <div key="s" className="w-36">
                  <Progress value={74} label="Amber tone example" tone="amber" />
                </div>,
                <span key="m" className="text-xs text-sub">Warning: threshold approaching.</span>,
              ],
              note: "Escalate to coral above 85–90%.",
            },
            {
              label: "coral",
              cells: [
                <div key="s" className="w-36">
                  <Progress value={92} label="Coral tone example" tone="coral" />
                </div>,
                <span key="m" className="text-xs text-sub">Critical, overdue or exhausted quota.</span>,
              ],
              note: "Ink fill text contrast is not involved here; numeric label carries meaning.",
            },
          ]}
        />
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 11 · Charts                                                                */
/* -------------------------------------------------------------------------- */

export function ChartsSection() {
  const monthly = useMemo(() => getMonthlyUsage(referenceData.usageEvents), []);
  const breakdown = useMemo(() => getModelBreakdown(referenceData.usageEvents), []);
  const cache = useMemo(() => getCacheStats(referenceData.usageEvents), []);

  const sparkPoints = monthly.map((point) => ({ label: point.label, value: point.billedUsd }));
  const barPoints = monthly.map((point) => ({ label: point.label, value: point.runs }));

  return (
    <DesignSystemSection
      slug="charts"
      index={11}
      name="Charts"
      summary="Token-aware Recharts wrappers that resolve CSS variables at runtime and ship summaries plus hidden data tables."
      anatomy={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Live anatomy · SpendRevenueChart from seed selector data">
            <SpendRevenueChart data={monthly} height={280} />
          </DemoPanel>
          <ol className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            <AnatomyCallout index={1} title="Runtime token resolution">
              useChartTokens reads getComputedStyle on the document element and re-reads whenever data-theme,
              data-accent, class or style changes. No color literals exist in chart code.
            </AnatomyCallout>
            <AnatomyCallout index={2} title="Accessible frame">
              ChartFrame hides the SVG from assistive tech, provides an sr-only figcaption summary, a visually hidden
              data table and a legend with token swatches.
            </AnatomyCallout>
            <AnatomyCallout index={3} title="Hard tooltip styling">
              Tooltips use surface fill, 2px ink border, 0 radius and a 4px hard ink shadow, matching the rest of the
              Neo-Brutalist surface language.
            </AnatomyCallout>
            <AnatomyCallout index={4} title="Seed-derived data">
              Every example on this screen reads the same selectors as Overview, Usage and the quota meter, so totals
              agree everywhere in the demo.
            </AnatomyCallout>
            <AnatomyCallout index={5} title="Animation">
              Charts render statically (no entry animation on the main series) so screenshots, reduced-motion users
              and keyboard readers see final values immediately.
            </AnatomyCallout>
            <AnatomyCallout index={6} title="Responsive container">
              Each wrapper draws inside ResponsiveContainer with a fixed pixel height prop. Parents must supply
              width; charts never force horizontal page scroll.
            </AnatomyCallout>
          </ol>
        </div>
      }
      variants={
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <DemoPanel title="MiniSparkline · monthly billed revenue">
              <MiniSparkline data={sparkPoints} height={110} />
            </DemoPanel>
            <DemoPanel title="MiniBarChart · AI runs per month">
              <MiniBarChart data={barPoints} height={200} label="Runs per month" />
            </DemoPanel>
          </div>
          <DemoPanel title="ModelCostChart · token spend by model">
            <ModelCostChart rows={breakdown} height={280} />
          </DemoPanel>
          <DemoPanel title="CacheSplitChart · cached vs uncached input and output">
            <CacheSplitChart stats={cache} height={280} />
          </DemoPanel>
        </div>
      }
      sizes={
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <DemoPanel title="Compact chart height · 220px">
              <SpendRevenueChart data={monthly} height={220} />
            </DemoPanel>
            <DemoPanel title="Standard chart height · 300px">
              <SpendRevenueChart data={monthly} height={300} />
            </DemoPanel>
          </div>
          <TableWrap label="Chart wrapper size reference" tableClassName="min-w-[560px]">
            <THead>
              <tr>
                <TH>Wrapper</TH>
                <TH>Default height</TH>
                <TH>Height prop</TH>
                <TH>Best for</TH>
              </tr>
            </THead>
            <TBody>
              <TR>
                <TD><span className="font-mono text-xs font-bold text-fg">MiniSparkline</span></TD>
                <TD><span className="font-mono text-xs text-fg">96px</span></TD>
                <TD><span className="text-xs text-sub">Optional number</span></TD>
                <TD><span className="text-xs text-sub">KPI cards and inline revenue trends</span></TD>
              </TR>
              <TR>
                <TD><span className="font-mono text-xs font-bold text-fg">MiniBarChart</span></TD>
                <TD><span className="font-mono text-xs text-fg">200px</span></TD>
                <TD><span className="text-xs text-sub">Optional number</span></TD>
                <TD><span className="text-xs text-sub">Run counts by period inside summary cards</span></TD>
              </TR>
              <TR>
                <TD><span className="font-mono text-xs font-bold text-fg">SpendRevenueChart</span></TD>
                <TD><span className="font-mono text-xs text-fg">280px</span></TD>
                <TD><span className="text-xs text-sub">280–360px</span></TD>
                <TD><span className="text-xs text-sub">Overview and usage trend panels</span></TD>
              </TR>
              <TR>
                <TD><span className="font-mono text-xs font-bold text-fg">ModelCostChart</span></TD>
                <TD><span className="font-mono text-xs text-fg">280px</span></TD>
                <TD><span className="text-xs text-sub">Optional number</span></TD>
                <TD><span className="text-xs text-sub">Spend split by model in Usage</span></TD>
              </TR>
              <TR>
                <TD><span className="font-mono text-xs font-bold text-fg">CacheSplitChart</span></TD>
                <TD><span className="font-mono text-xs text-fg">280px</span></TD>
                <TD><span className="text-xs text-sub">Optional number</span></TD>
                <TD><span className="text-xs text-sub">Cached input economics on Usage</span></TD>
              </TR>
            </TBody>
          </TableWrap>
        </div>
      }
      states={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Theme and accent reaction">
            <p className="text-sm leading-relaxed text-sub">
              Toggle the theme or accent from the topbar while watching this panel. The sparkline below re-reads the
              resolved CSS variables and redraws with the active accent, surface and ink tokens — no chart code changes
              and no hex values anywhere.
            </p>
            <div className="mt-3 border-2 border-ink bg-bg p-3">
              <MiniSparkline data={sparkPoints} height={96} />
            </div>
          </DemoPanel>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <SpecimenTile label="Legend swatch" note="12px bordered square plus mono uppercase label">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wide text-sub">
                <span aria-hidden="true" className="inline-block size-3 border-2 border-ink bg-accent" />
                Token spend
              </span>
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wide text-sub">
                <span aria-hidden="true" className="inline-block size-3 border-2 border-ink bg-cyan" />
                Billed revenue
              </span>
            </SpecimenTile>
            <SpecimenTile label="Hidden data table" note="sr-only table gives every plotted value as text">
              <span className="font-mono text-[11px] text-sub">Dec 2026 · $31,400.00</span>
            </SpecimenTile>
            <SpecimenTile label="Empty data guard" note="Rows come from selectors; all seed months have events">
              <Badge tone="outline">6 months · 48 runs</Badge>
            </SpecimenTile>
          </div>
        </div>
      }
      matrix={
        <MatrixTable
          caption="Chart wrapper matrix"
          columns={["Specimen", "Series fills", "Use when"]}
          rows={[
            {
              label: "SpendRevenueChart",
              cells: [
                <Badge key="b" tone="accent">
                  Bars + line
                </Badge>,
                <code key="c" className="font-mono text-[11px] text-fg">
                  accent · cyan · ink grid
                </code>,
                "Comparing monthly token spend against billed revenue and margin.",
              ],
              note: "Legend sits below the plot with a text summary.",
            },
            {
              label: "ModelCostChart",
              cells: [
                <Badge key="b" tone="cyan">
                  Horizontal bars
                </Badge>,
                <code key="c" className="font-mono text-[11px] text-fg">
                  accent · cyan · emerald · amber · coral · soft
                </code>,
                "Ranking spend concentration across models in Usage.",
              ],
              note: "Cycles the six MODEL_FILL_KEYS in order.",
            },
            {
              label: "CacheSplitChart",
              cells: [
                <Badge key="b" tone="amber">
                  Split bar
                </Badge>,
                <code key="c" className="font-mono text-[11px] text-fg">
                  cyan · accent · amber
                </code>,
                "Showing cached input, uncached input and output token shares.",
              ],
              note: "Summary states the cache hit ratio in words.",
            },
            {
              label: "Mini charts",
              cells: [
                <Badge key="b" tone="emerald">
                  Inline cards
                </Badge>,
                <code key="c" className="font-mono text-[11px] text-fg">
                  accent fill · ink stroke
                </code>,
                "Small KPI trends where the headline number carries the meaning.",
              ],
              note: "Hidden tables keep values accessible.",
            },
          ]}
        />
      }
    />
  );
}
