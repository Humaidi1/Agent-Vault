"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { LinkButton } from "@/components/ui/LinkButton";
import { Progress } from "@/components/ui/Progress";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Switch } from "@/components/ui/Switch";
import { Textarea } from "@/components/ui/Textarea";
import { useAppState } from "@/providers/AppStateProvider";
import { AnatomyCallout, DemoPanel, DesignSystemSection, MatrixTable, SpecimenTile, SnippetHint } from "./DesignSystemSection";

/* -------------------------------------------------------------------------- */
/* 01 · Buttons                                                                */
/* -------------------------------------------------------------------------- */

export function ButtonsSection() {
  const { toast } = useAppState();
  const press = (label: string) => () =>
    toast({
      title: `${label} activated`,
      description: "The hard shadow collapses and the control translates 3px on press.",
      tone: "info",
    });

  return (
    <DesignSystemSection
      slug="buttons"
      index={1}
      name="Buttons"
      summary="Action controls with 2px ink borders, hard offset shadows, token fills and a physical 3px press translation."
      anatomy={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Live anatomy · primary action and icon-only control">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                size="md"
                onClick={press("Approve artifact")}
                leftIcon={<Check size={16} strokeWidth={2.5} aria-hidden="true" />}
              >
                Approve artifact
              </Button>
              <IconButton label="Copy summary" variant="secondary" onClick={press("Copy summary")}>
                <Copy size={18} strokeWidth={2.5} aria-hidden="true" />
              </IconButton>
              <span className="font-mono text-[11px] text-soft">
                border-2 · shadow-brutal-sm · active offset 3px
              </span>
            </div>
          </DemoPanel>
          <ol className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            <AnatomyCallout index={1} title="Ink border and square corners">
              Every button uses <code className="font-bold">border-2 border-ink</code>. The global radius token is 0px,
              so controls stay sharp in both themes.
            </AnatomyCallout>
            <AnatomyCallout index={2} title="Token fill with ink text">
              Primary uses <code className="font-bold">bg-accent text-accent-ink</code>; danger swaps in coral. Text on
              bright fills is always ink, never white, to hold AA contrast.
            </AnatomyCallout>
            <AnatomyCallout index={3} title="Hard shadow and press physics">
              <code className="font-bold">shadow-brutal-sm</code> is 3px 3px 0. On <code className="font-bold">:active</code>{" "}
              the button translates 3px on both axes and the shadow collapses to none.
            </AnatomyCallout>
            <AnatomyCallout index={4} title="Accessible names for icons">
              Leading icons are decorative and carry <code className="font-bold">aria-hidden</code>. Icon-only controls
              use IconButton, whose required <code className="font-bold">label</code> prop becomes{" "}
              <code className="font-bold">aria-label</code> and a tooltip title.
            </AnatomyCallout>
            <AnatomyCallout index={5} title="Disabled and loading states">
              Disabled buttons use muted fill, disabled text token and no shadow. Loading sets{" "}
              <code className="font-bold">aria-busy</code>, swaps in a spinner and blocks pointer activation.
            </AnatomyCallout>
            <AnatomyCallout index={6} title="Links that press like buttons">
              Route actions use LinkButton or <code className="font-bold">buttonClass()</code> so anchors share the same
              border, shadow and press feedback without nesting a button inside a link.
            </AnatomyCallout>
          </ol>
        </div>
      }
      variants={
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <SpecimenTile label="Primary" note="variant=primary · bg-accent text-accent-ink">
              <Button variant="primary" onClick={press("Primary button")}>
                Approve artifact
              </Button>
            </SpecimenTile>
            <SpecimenTile label="Secondary" note="variant=secondary · bg-surface text-fg">
              <Button variant="secondary" onClick={press("Secondary button")}>
                Request changes
              </Button>
            </SpecimenTile>
            <SpecimenTile label="Danger" note="variant=danger · bg-coral text-accent-ink">
              <Button
                variant="danger"
                onClick={press("Danger button")}
                leftIcon={<Trash2 size={16} strokeWidth={2.5} aria-hidden="true" />}
              >
                Delete draft
              </Button>
            </SpecimenTile>
            <SpecimenTile label="Outline" note="variant=outline · bg-bg text-fg">
              <Button variant="outline" onClick={press("Outline button")}>
                Clear filters
              </Button>
            </SpecimenTile>
            <SpecimenTile label="Ghost" note="variant=ghost · bg-muted text-fg">
              <Button
                variant="ghost"
                onClick={press("Ghost button")}
                leftIcon={<Plus size={16} strokeWidth={2.5} aria-hidden="true" />}
              >
                Add line item
              </Button>
            </SpecimenTile>
            <SpecimenTile label="Icon only" note="IconButton with required label prop">
              <IconButton label="Download usage CSV" variant="outline" onClick={press("Icon button")}>
                <Download size={18} strokeWidth={2.5} aria-hidden="true" />
              </IconButton>
              <IconButton label="Copy payload JSON" variant="secondary" onClick={press("Secondary icon")}>
                <Copy size={18} strokeWidth={2.5} aria-hidden="true" />
              </IconButton>
            </SpecimenTile>
          </div>
          <DemoPanel title="Route actions rendered as links">
            <div className="flex flex-wrap items-center gap-3">
              <LinkButton href="/projects" variant="primary" size="md">
                Open projects
                <ArrowUpRight size={16} strokeWidth={2.5} aria-hidden="true" />
              </LinkButton>
              <LinkButton href="/invoices" variant="secondary" size="md">
                Review invoices
                <ArrowRight size={16} strokeWidth={2.5} aria-hidden="true" />
              </LinkButton>
            </div>
          </DemoPanel>
          <SnippetHint>
            Primary is reserved for the single decisive action in a view. Secondary and outline support it; ghost is
            for dense toolbars. Every variant keeps the same 2px ink border.
          </SnippetHint>
        </div>
      }
      sizes={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Button sizes · sm 40px / md 44px / lg 48px">
            <div className="flex flex-wrap items-end gap-5">
              {(["sm", "md", "lg"] as const).map((size, sizeIndex) => (
                <div key={size} className="flex flex-col items-start gap-2">
                  <Button
                    size={size}
                    variant={size === "md" ? "primary" : "secondary"}
                    onClick={press(`Size ${size} button`)}
                    leftIcon={
                      <Save size={size === "sm" ? 14 : size === "md" ? 16 : 18} strokeWidth={2.5} aria-hidden="true" />
                    }
                  >
                    Save branding
                  </Button>
                  <span className="font-mono text-[10px] uppercase tracking-wide text-soft">
                    size={size} · {40 + sizeIndex * 4}px height
                  </span>
                </div>
              ))}
            </div>
          </DemoPanel>
          <DemoPanel title="IconButton sizes · square 40 / 44 / 48px">
            <div className="flex flex-wrap items-end gap-6">
              {(["sm", "md", "lg"] as const).map((size, sizeIndex) => (
                <div key={size} className="flex flex-col items-center gap-2">
                  <IconButton
                    label={`Copy summary at ${size} size`}
                    size={size}
                    variant="secondary"
                    onClick={press(`Icon ${size}`)}
                  >
                    <Copy
                      size={size === "sm" ? 15 : size === "md" ? 18 : 20}
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                  </IconButton>
                  <span className="font-mono text-[10px] uppercase tracking-wide text-soft">
                    {size} · {40 + sizeIndex * 4}px
                  </span>
                </div>
              ))}
            </div>
          </DemoPanel>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SpecimenTile label="Full width" note="fullWidth prop · spans its container">
              <Button
                variant="primary"
                fullWidth
                onClick={press("Full width button")}
                leftIcon={<Save size={16} strokeWidth={2.5} aria-hidden="true" />}
              >
                Save workspace branding
              </Button>
            </SpecimenTile>
            <SpecimenTile label="Touch target floor" note="All sizes stay at or above 40px for pointer and touch">
              <Badge tone="outline">sm 40px</Badge>
              <Badge tone="outline">md 44px</Badge>
              <Badge tone="outline">lg 48px</Badge>
            </SpecimenTile>
          </div>
        </div>
      }
      states={
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <SpecimenTile label="Default" note="3px hard shadow · ink border · token fill">
            <Button variant="primary" onClick={press("Default state")}>
              Save branding
            </Button>
          </SpecimenTile>
          <SpecimenTile label="Hover (forced preview)" note="Fill shifts to muted; real hover applies on pointer over">
            <span
              aria-hidden="true"
              className="inline-flex h-11 items-center border-2 border-ink bg-muted px-4 text-sm font-bold leading-none text-fg shadow-brutal-sm"
            >
              Save branding
            </span>
          </SpecimenTile>
          <SpecimenTile label="Pressed / active (forced preview)" note="translate(3px, 3px) and shadow removed">
            <span
              aria-hidden="true"
              className="inline-flex h-11 translate-x-[3px] translate-y-[3px] items-center border-2 border-ink bg-accent px-4 text-sm font-bold leading-none text-accent-ink"
            >
              Save branding
            </span>
          </SpecimenTile>
          <SpecimenTile label="Focus-visible (forced preview)" note="3px solid accent outline with 2px offset">
            <span
              aria-hidden="true"
              className="inline-flex h-11 items-center border-2 border-ink bg-accent px-4 text-sm font-bold leading-none text-accent-ink shadow-brutal-sm outline-3 outline-offset-2 outline-accent"
            >
              Save branding
            </span>
          </SpecimenTile>
          <SpecimenTile label="Disabled" note="Muted fill, disabled text token, shadow none, not focusable">
            <Button variant="primary" disabled leftIcon={<Save size={16} strokeWidth={2.5} aria-hidden="true" />}>
              Save branding
            </Button>
          </SpecimenTile>
          <SpecimenTile label="Loading" note="aria-busy=true · spinner replaces leading icon">
            <Button variant="primary" loading loadingLabel="Saving branding">
              Save branding
            </Button>
          </SpecimenTile>
        </div>
      }
      matrix={
        <div className="flex flex-col gap-3">
          <MatrixTable
            caption="Button variant usage matrix"
            columns={["Visual", "Token pairing", "Use when"]}
            rows={[
              {
                label: "Primary",
                cells: [
                  <span
                    key="primary"
                    className="inline-flex h-9 items-center border-2 border-ink bg-accent px-3 text-xs font-bold text-accent-ink shadow-brutal-sm"
                  >
                    Approve
                  </span>,
                  <code key="pairing" className="font-mono text-[11px] text-fg">
                    bg-accent text-accent-ink
                  </code>,
                  "One decisive action per view: Save, Approve, Create.",
                ],
                note: "High emphasis; never stack two primaries.",
              },
              {
                label: "Secondary",
                cells: [
                  <span
                    key="secondary"
                    className="inline-flex h-9 items-center border-2 border-ink bg-surface px-3 text-xs font-bold text-fg shadow-brutal-sm"
                  >
                    Cancel
                  </span>,
                  <code key="pairing" className="font-mono text-[11px] text-fg">
                    bg-surface text-fg
                  </code>,
                  "Supporting actions next to a primary or danger action.",
                ],
                note: "Default for dialog footers.",
              },
              {
                label: "Danger",
                cells: [
                  <span
                    key="danger"
                    className="inline-flex h-9 items-center border-2 border-ink bg-coral px-3 text-xs font-bold text-accent-ink shadow-brutal-sm"
                  >
                    Revoke
                  </span>,
                  <code key="pairing" className="font-mono text-[11px] text-fg">
                    bg-coral text-accent-ink
                  </code>,
                  "Destructive confirmations: delete draft, revoke key, request changes.",
                ],
                note: "Ink text on coral passes AA.",
              },
              {
                label: "Outline",
                cells: [
                  <span
                    key="outline"
                    className="inline-flex h-9 items-center border-2 border-ink bg-bg px-3 text-xs font-bold text-fg shadow-brutal-sm"
                  >
                    Clear filters
                  </span>,
                  <code key="pairing" className="font-mono text-[11px] text-fg">
                    bg-bg text-fg
                  </code>,
                  "Tertiary actions on busy or muted surfaces.",
                ],
                note: "Keeps canvas visible behind the control.",
              },
              {
                label: "Ghost",
                cells: [
                  <span
                    key="ghost"
                    className="inline-flex h-9 items-center border-2 border-ink bg-muted px-3 text-xs font-bold text-fg shadow-brutal-sm"
                  >
                    Add row
                  </span>,
                  <code key="pairing" className="font-mono text-[11px] text-fg">
                    bg-muted text-fg
                  </code>,
                  "Low-emphasis controls inside dense toolbars and lists.",
                ],
                note: "Still bordered — ghost is not borderless.",
              },
              {
                label: "Icon only",
                cells: [
                  <span
                    key="icon"
                    className="inline-flex size-9 items-center justify-center border-2 border-ink bg-surface text-fg shadow-brutal-sm"
                  >
                    <Copy size={16} strokeWidth={2.5} aria-hidden="true" />
                  </span>,
                  <code key="pairing" className="font-mono text-[11px] text-fg">
                    IconButton + label
                  </code>,
                  "Toolbar glyph actions with no visible text.",
                ],
                note: "label prop maps to aria-label and title.",
              },
            ]}
          />
          <SnippetHint>
            Button class order is fixed in the primitive. Compose with className for layout only (for example margins or
            full width) instead of overriding fill or border tokens.
          </SnippetHint>
        </div>
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 02 · Badges                                                                 */
/* -------------------------------------------------------------------------- */

export function BadgesSection() {
  const tones: Array<{
    tone: "accent" | "cyan" | "emerald" | "amber" | "coral" | "neutral" | "outline" | "inverse";
    label: string;
    use: string;
    recipe: string;
  }> = [
    { tone: "accent", label: "Active", use: "Active nav, highlights and live states.", recipe: "bg-accent text-accent-ink" },
    { tone: "cyan", label: "Kestrel Health", use: "Client org chips and informational tags.", recipe: "bg-cyan text-accent-ink" },
    { tone: "emerald", label: "Paid", use: "Success, paid, approved and healthy.", recipe: "bg-emerald text-accent-ink" },
    { tone: "amber", label: "Pending", use: "Waiting, stale or warning states.", recipe: "bg-amber text-accent-ink" },
    { tone: "coral", label: "Overdue", use: "Overdue, failed, destructive and blocked.", recipe: "bg-coral text-accent-ink" },
    { tone: "neutral", label: "Draft", use: "Muted meta, counts and default states.", recipe: "bg-muted text-fg" },
    { tone: "outline", label: "v1.2", use: "Versions, scopes and secondary tags.", recipe: "bg-surface text-fg" },
    { tone: "inverse", label: "Demo", use: "Inverted chips on canvas or light fills.", recipe: "bg-inverse text-bg" },
  ];

  return (
    <DesignSystemSection
      slug="badges"
      index={2}
      name="Badges"
      summary="Compact mono status pills with a 2px ink border, token fills and ink-on-fill contrast."
      anatomy={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Live anatomy · status pills and a non-mono label">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">In review</Badge>
              <Badge tone="cyan">Kestrel Health</Badge>
              <Badge tone="emerald">
                <Check size={12} strokeWidth={3} aria-hidden="true" />
                Paid
              </Badge>
              <Badge tone="coral">Overdue</Badge>
              <Badge tone="inverse">Demo workspace</Badge>
              <Badge tone="outline" mono={false}>
                Client Viewer
              </Badge>
            </div>
          </DemoPanel>
          <ol className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            <AnatomyCallout index={1} title="Always bordered and square">
              <code className="font-bold">border-2 border-ink</code> with the 0px radius token. Badges are never
              borderless floating dots; color is always reinforced by a text label.
            </AnatomyCallout>
            <AnatomyCallout index={2} title="Tone fills carry ink text">
              Bright fills pair with <code className="font-bold">text-accent-ink</code>: lime, cyan, emerald, amber
              and coral. Neutral uses muted with text-fg; inverse pairs bg-inverse with text-bg.
            </AnatomyCallout>
            <AnatomyCallout index={3} title="Mono micro type">
              Default badges use font-mono at 11px, bold, uppercase with wide tracking — built for statuses, IDs,
              versions, token counts and scope tags.
            </AnatomyCallout>
            <AnatomyCallout index={4} title="Non-mono human labels">
              Pass <code className="font-bold">mono=&#123;false&#125;</code> for names like roles or client orgs. The
              border, padding and tone fill stay identical.
            </AnatomyCallout>
            <AnatomyCallout index={5} title="Non-interactive by design">
              Badge renders a span. It has no hover, pressed or disabled state and must never be the only control for an
              action.
            </AnatomyCallout>
            <AnatomyCallout index={6} title="Wrapping and truncation">
              <code className="font-bold">max-w-full</code> keeps long labels inside their flex parent. Pair with{" "}
              <code className="font-bold">truncate</code> or allow wrapping inside tight table cells.
            </AnatomyCallout>
          </ol>
        </div>
      }
      variants={
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {tones.map((entry) => (
              <SpecimenTile key={entry.tone} label={`tone=${entry.tone}`} note={entry.use}>
                <Badge tone={entry.tone}>{entry.label}</Badge>
              </SpecimenTile>
            ))}
          </div>
          <SnippetHint>
            There are eight tones and no arbitrary color prop. If a new semantic state is needed, reuse the closest
            tone or add a token across all four mirrors first.
          </SnippetHint>
        </div>
      }
      sizes={
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <SpecimenTile label="Compact density" note="className=&quot;px-1.5 py-0 text-[10px]&quot;">
              <Badge tone="accent" className="px-1.5 py-0 text-[10px]">
                Draft
              </Badge>
              <Badge tone="coral" className="px-1.5 py-0 text-[10px]">
                3 overdue
              </Badge>
            </SpecimenTile>
            <SpecimenTile label="Default density" note="px-2 py-0.5 text-[11px] · built into Badge">
              <Badge tone="cyan">Kestrel Health</Badge>
              <Badge tone="outline">v1.2</Badge>
            </SpecimenTile>
            <SpecimenTile label="Roomy density" note="className=&quot;px-3 py-1 text-xs&quot;">
              <Badge tone="emerald" className="px-3 py-1 text-xs">
                Approved by client
              </Badge>
            </SpecimenTile>
            <SpecimenTile label="Constrained width" note="max-w-full + Truncate for narrow table cells">
              <span className="min-w-0 max-w-40">
                <Badge tone="amber" className="max-w-full">
                  <span className="truncate">Changes requested on handoff summary</span>
                </Badge>
              </span>
            </SpecimenTile>
          </div>
          <SnippetHint>
            Badge density is adjusted with padding and text utilities; the 2px ink border is never reduced so pills keep
            the same visual weight next to buttons and inputs.
          </SnippetHint>
        </div>
      }
      states={
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <SpecimenTile label="Label only" note="The default and most legible form">
              <Badge tone="amber">Pending</Badge>
            </SpecimenTile>
            <SpecimenTile label="With icon" note="Icon is aria-hidden; label still carries the meaning">
              <Badge tone="emerald">
                <Check size={12} strokeWidth={3} aria-hidden="true" />
                Paid
              </Badge>
              <Badge tone="coral">
                <ShieldAlert size={12} strokeWidth={2.5} aria-hidden="true" />
                Overdue
              </Badge>
            </SpecimenTile>
            <SpecimenTile label="Inline square marker" note="Decorative marker complements the label">
              <Badge tone="accent">
                <span aria-hidden="true" className="size-2 border border-ink bg-accent-ink" />
                Live
              </Badge>
            </SpecimenTile>
            <SpecimenTile label="Inverse chip" note="Used on canvas surfaces for the demo-mode indicator">
              <Badge tone="inverse">Demo workspace · local data</Badge>
            </SpecimenTile>
            <SpecimenTile label="Non-mono label" note="mono={false} for roles and org names">
              <Badge tone="outline" mono={false}>
                Client Viewer
              </Badge>
              <Badge tone="neutral" mono={false}>
                <span className="sr-only">Tone fallback example: </span>
                Strategist
              </Badge>
            </SpecimenTile>
            <SpecimenTile label="No interactive states" note="Spans only — no hover, pressed, focus or disabled styles">
              <Badge tone="neutral">Draft</Badge>
              <span className="font-mono text-[10px] uppercase tracking-wide text-soft">static specimen</span>
            </SpecimenTile>
          </div>
        </div>
      }
      matrix={
        <MatrixTable
          caption="Badge tone matrix"
          columns={["Live specimen", "Fill recipe", "Semantic use"]}
          rows={tones.map((entry) => ({
            label: entry.tone,
            cells: [
              <Badge key="specimen" tone={entry.tone}>
                {entry.label}
              </Badge>,
              <code key="recipe" className="font-mono text-[11px] text-fg">
                {entry.recipe}
              </code>,
              entry.use,
            ],
            note: entry.tone === "inverse" ? "text-bg flips with the theme." : "Ink text passes AA on this fill.",
          }))}
        />
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 03 · Cards                                                                  */
/* -------------------------------------------------------------------------- */

export function CardsSection() {
  return (
    <DesignSystemSection
      slug="cards"
      name="Cards"
      index={3}
      summary="Bordered surfaces with hard offset shadows, a composable header and nested muted wells."
      anatomy={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Live anatomy · Card with CardHeader, badge action and inner well">
            <Card shadow="md">
              <CardHeader
                title="Clinician Handoff Summary"
                description="Kestrel Health · Intake triage"
                action={<Badge tone="accent">In review</Badge>}
              />
              <div className="mt-4 flex flex-col gap-3 border-2 border-ink bg-muted p-3.5">
                <div className="flex items-center justify-between font-mono text-[11px] text-soft">
                  <span>Review progress</span>
                  <span className="font-bold text-fg">68%</span>
                </div>
                <Progress value={68} label="Clinician Handoff Summary review progress" tone="accent" />
              </div>
            </Card>
          </DemoPanel>
          <ol className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            <AnatomyCallout index={1} title="Shell">
              <code className="font-bold">border-2 border-ink bg-surface text-fg</code> and square corners. Cards are the
              primary surface for grouped content, tables and forms.
            </AnatomyCallout>
            <AnatomyCallout index={2} title="Hard shadow scale">
              Default is <code className="font-bold">shadow-brutal-sm</code> (3px). Use md (5px) for hero panels and lg
              (8px) only for overlays. Shadows are solid ink offsets with zero blur.
            </AnatomyCallout>
            <AnatomyCallout index={3} title="Composable header">
              CardHeader renders a display title, optional description and a right-aligned action slot that wraps on
              small screens.
            </AnatomyCallout>
            <AnatomyCallout index={4} title="Nested wells">
              Inner sections use <code className="font-bold">border-2 border-ink bg-muted</code> with no shadow so
              grouping reads clearly without stacking offsets.
            </AnatomyCallout>
            <AnatomyCallout index={5} title="Padding">
              Default padding is <code className="font-bold">p-4 sm:p-5</code>. Pass{" "}
              <code className="font-bold">padded=&#123;false&#125;</code> for edge-to-edge tables, lists or custom
              bands.
            </AnatomyCallout>
            <AnatomyCallout index={6} title="Interactive cards">
              When the whole card is a target, render a Link or button with the same border and shadow classes plus{" "}
              <code className="font-bold">active:translate-x-[3px]</code>. Never nest a button inside a link.
            </AnatomyCallout>
          </ol>
        </div>
      }
      variants={
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Card shadow="sm" className="flex flex-col gap-2">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">shadow=&quot;sm&quot;</p>
            <p className="text-sm font-bold text-fg">Default panel</p>
            <p className="text-xs leading-relaxed text-sub">
              3px offset for compact summaries, list wrappers and dashboard widgets.
            </p>
          </Card>
          <Card shadow="md" className="flex flex-col gap-2">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">shadow=&quot;md&quot;</p>
            <p className="text-sm font-bold text-fg">Elevated panel</p>
            <p className="text-xs leading-relaxed text-sub">
              5px offset for primary content panels and preview frames.
            </p>
          </Card>
          <Card shadow="lg" className="flex flex-col gap-2">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">shadow=&quot;lg&quot;</p>
            <p className="text-sm font-bold text-fg">Overlay-level panel</p>
            <p className="text-xs leading-relaxed text-sub">
              8px offset reserved for modals, drawers and large feature sheets.
            </p>
          </Card>
          <Card shadow="none" className="flex flex-col gap-2 bg-muted">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">shadow=&quot;none&quot;</p>
            <p className="text-sm font-bold text-fg">Muted flat panel</p>
            <p className="text-xs leading-relaxed text-sub">
              Nested sections and callouts that should not compete with their parent card.
            </p>
          </Card>
          <Card padded={false} className="overflow-hidden">
            <div className="border-b-2 border-ink bg-inverse px-4 py-3 text-bg">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]">Unpadded card</p>
              <p className="mt-0.5 text-sm font-bold">Edge-to-edge bands</p>
            </div>
            <p className="p-4 text-xs leading-relaxed text-sub">
              Use <code className="font-mono font-bold text-fg">padded=&#123;false&#125;</code> when a table, header band
              or list needs to touch the card border.
            </p>
          </Card>
          <Link
            href="/design-system"
            className="flex flex-col gap-2 border-2 border-ink bg-surface p-4 text-fg shadow-brutal-sm hover:bg-muted active:translate-x-[3px] active:translate-y-[3px] active:shadow-none sm:p-5"
          >
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">Interactive link card</p>
            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-fg">
              Open the audit workflow
              <ArrowUpRight size={15} strokeWidth={2.5} aria-hidden="true" />
            </p>
            <p className="text-xs leading-relaxed text-sub">
              Whole-card links keep press physics and use a muted hover fill. No nested buttons inside.
            </p>
          </Link>
        </div>
      }
      sizes={
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card padded={false} className="flex flex-col gap-2 p-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">Compact padding</p>
              <p className="text-sm font-bold text-fg">p-3 · dense sidebars</p>
              <p className="text-xs text-sub">Tight panels, filter groups, nested summaries.</p>
            </Card>
            <Card className="flex flex-col gap-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">Default padding</p>
              <p className="text-sm font-bold text-fg">p-4 sm:p-5 · standard</p>
              <p className="text-xs text-sub">Most dashboard, form and table-hosting cards.</p>
            </Card>
            <Card padded={false} className="flex flex-col gap-2 p-6 sm:p-7">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">Spacious padding</p>
              <p className="text-sm font-bold text-fg">p-6 sm:p-7 · feature panels</p>
              <p className="text-xs text-sub">Preview frames, empty states and marketing panels.</p>
            </Card>
          </div>
          <DemoPanel title="Shadow offsets · 3px / 5px / 8px">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div className="flex h-24 items-center justify-center border-2 border-ink bg-surface font-mono text-xs font-bold text-fg shadow-brutal-sm">
                sm · 3px 3px 0
              </div>
              <div className="flex h-24 items-center justify-center border-2 border-ink bg-surface font-mono text-xs font-bold text-fg shadow-brutal-md">
                md · 5px 5px 0
              </div>
              <div className="flex h-24 items-center justify-center border-2 border-ink bg-surface font-mono text-xs font-bold text-fg shadow-brutal-lg">
                lg · 8px 8px 0
              </div>
            </div>
          </DemoPanel>
        </div>
      }
      states={
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <SpecimenTile label="Default" note="Surface fill, 2px border, 3px shadow">
            <Card className="w-full" shadow="sm">
              <p className="text-sm font-bold text-fg">Clinician Handoff Summary</p>
              <p className="mt-1 text-xs text-sub">Kestrel Health · Intake triage</p>
            </Card>
          </SpecimenTile>
          <SpecimenTile label="Hover (forced preview)" note="Interactive card fill shifts to muted">
            <div className="w-full border-2 border-ink bg-muted p-4 text-fg shadow-brutal-sm">
              <p className="text-sm font-bold">Clinician Handoff Summary</p>
              <p className="mt-1 text-xs text-sub">Kestrel Health · Intake triage</p>
            </div>
          </SpecimenTile>
          <SpecimenTile label="Pressed (forced preview)" note="Translate 3px, shadow removed">
            <div className="w-full translate-x-[3px] translate-y-[3px] border-2 border-ink bg-surface p-4 text-fg">
              <p className="text-sm font-bold">Clinician Handoff Summary</p>
              <p className="mt-1 text-xs text-sub">Kestrel Health · Intake triage</p>
            </div>
          </SpecimenTile>
          <SpecimenTile label="Selected (queue item)" note="Muted fill plus 3px ink outline offset 2px">
            <div className="w-full border-2 border-ink bg-muted p-4 text-fg shadow-brutal-sm outline-3 outline-offset-2 outline-ink">
              <p className="text-sm font-bold">Clinician Handoff Summary</p>
              <p className="mt-1 text-xs text-sub">Selected in approval queue</p>
            </div>
          </SpecimenTile>
          <SpecimenTile label="Nested well" note="bg-muted, 2px border, no shadow">
            <div className="w-full border-2 border-ink bg-surface p-3 shadow-brutal-sm">
              <div className="border-2 border-ink bg-muted p-3">
                <p className="font-mono text-[11px] font-bold text-fg">Inner well</p>
                <p className="mt-1 text-xs text-sub">Holds secondary metrics or filters.</p>
              </div>
            </div>
          </SpecimenTile>
          <SpecimenTile label="Empty panel" note="Pair a card-sized region with EmptyState">
            <EmptyState title="No artifacts" description="Nothing matches this filter yet." className="w-full" />
          </SpecimenTile>
          <SpecimenTile label="Loading skeleton" note="Placeholder bars; motion stops under reduced-motion">
            <div className="flex w-full flex-col gap-2 border-2 border-ink bg-surface p-4 shadow-brutal-sm">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-4/5" />
              <span className="sr-only">Loading card content</span>
            </div>
          </SpecimenTile>
        </div>
      }
      matrix={
        <MatrixTable
          caption="Card composition matrix"
          columns={["Specimen", "Recipe", "Use when"]}
          rows={[
            {
              label: "Content card",
              cells: [
                <span key="visual" className="inline-flex items-center border-2 border-ink bg-surface px-3 py-2 text-xs font-bold text-fg shadow-brutal-sm">
                  Card + CardHeader
                </span>,
                <code key="recipe" className="font-mono text-[11px] text-fg">
                  border-2 bg-surface shadow-brutal-sm
                </code>,
                "Grouping forms, previews and lists on the canvas.",
              ],
              note: "Standard padding p-4 sm:p-5.",
            },
            {
              label: "KPI card",
              cells: [
                <span key="visual" className="inline-flex items-center gap-2 border-2 border-ink bg-surface px-3 py-2 font-mono text-xs font-bold text-fg shadow-brutal-sm">
                  <span className="size-4 border-2 border-ink bg-accent" />
                  $31,400
                </span>,
                <code key="recipe" className="font-mono text-[11px] text-fg">
                  Card + mono metric + delta Badge
                </code>,
                "Top-of-screen summary metrics with context copy.",
              ],
              note: "Icon tile uses accent + text-accent-ink.",
            },
            {
              label: "Nested well",
              cells: [
                <span key="visual" className="inline-flex items-center border-2 border-ink bg-muted px-3 py-2 text-xs font-bold text-fg">
                  Muted well
                </span>,
                <code key="recipe" className="font-mono text-[11px] text-fg">
                  border-2 bg-muted
                </code>,
                "Secondary content inside a card without a second shadow.",
              ],
              note: "Never nest a shadowed card inside a shadowed card.",
            },
            {
              label: "Interactive card",
              cells: [
                <span key="visual" className="inline-flex items-center gap-1.5 border-2 border-ink bg-surface px-3 py-2 text-xs font-bold text-fg shadow-brutal-sm">
                  Open project
                  <ArrowUpRight size={13} strokeWidth={2.5} aria-hidden="true" />
                </span>,
                <code key="recipe" className="font-mono text-[11px] text-fg">
                  Link + hover:bg-muted + active offset
                </code>,
                "Whole-card navigation or selection in a board or list.",
              ],
              note: "Keep inner actions out; make the whole card the target.",
            },
          ]}
        />
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 04 · Inputs                                                                 */
/* -------------------------------------------------------------------------- */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function InputsSection() {
  const { toast } = useAppState();
  const [email, setEmail] = useState("maya@northbeam.studio");
  const [touched, setTouched] = useState(false);
  const [notes, setNotes] = useState("");
  const [client, setClient] = useState("cli_kestrel");
  const [reminders, setReminders] = useState(true);
  const [specOn, setSpecOn] = useState(true);
  const [specOff, setSpecOff] = useState(false);
  const [matrixOn, setMatrixOn] = useState(true);
  const [matrixOff, setMatrixOff] = useState(false);

  const trimmedEmail = email.trim();
  const validEmail = EMAIL_PATTERN.test(trimmedEmail);
  const emailError =
    touched && !validEmail
      ? trimmedEmail.length === 0
        ? "Work email is required."
        : "Enter a valid email address like maya@northbeam.studio."
      : undefined;

  const handleSubmit = () => {
    setTouched(true);
    if (!validEmail) {
      toast({
        title: "Fix the highlighted field",
        description: "The work email needs a valid address before the example form passes validation.",
        tone: "error",
      });
      return;
    }
    toast({
      title: "Example fields validated",
      description: `Ready for ${trimmedEmail} · ${client === "cli_kestrel" ? "Kestrel Health" : client === "cli_harbor" ? "Harbor Freight Systems" : "Solis Commerce"} · reminders ${reminders ? "on" : "off"}. Nothing was submitted or sent.`,
      tone: "success",
    });
  };

  return (
    <DesignSystemSection
      slug="inputs"
      index={4}
      name="Inputs"
      summary="Labelled text fields, selects, textareas and switches with hint and error wiring, 44px touch heights and square borders."
      anatomy={
        <div className="flex flex-col gap-4">
          <DemoPanel title="Live anatomy · labelled fields with hint, validation and toggle">
            <form
              className="grid grid-cols-1 gap-4 md:grid-cols-2"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                handleSubmit();
              }}
            >
              <Input
                id="ds-input-email"
                label="Work email"
                type="email"
                required
                value={email}
                error={emailError}
                hint="Used only inside this browser demo — never sent anywhere."
                placeholder="maya@northbeam.studio"
                onChange={(event) => setEmail(event.target.value)}
                onBlur={() => setTouched(true)}
              />
              <Select
                id="ds-input-client"
                label="Client org"
                value={client}
                hint="Client Viewer seats are scoped to one client org."
                onChange={(event) => setClient(event.target.value)}
              >
                <option value="cli_kestrel">Kestrel Health</option>
                <option value="cli_harbor">Harbor Freight Systems</option>
                <option value="cli_solis">Solis Commerce</option>
              </Select>
              <div className="md:col-span-2">
                <Textarea
                  id="ds-input-notes"
                  label="Review notes"
                  optional
                  rows={3}
                  value={notes}
                  placeholder="Optional context for the client reviewer…"
                  hint="Notes are local form state in this example."
                  onChange={(event) => setNotes(event.target.value)}
                />
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Switch checked={reminders} onCheckedChange={setReminders} label="Enable simulated review reminders" />
                <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-sub">
                  {reminders ? "Reminders on" : "Reminders off"}
                </span>
              </div>
              <div className="flex items-end justify-end">
                <Button type="submit" variant="primary" size="md">
                  Validate fields
                </Button>
              </div>
            </form>
          </DemoPanel>
          <ol className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            <AnatomyCallout index={1} title="FieldShell label">
              Every control requires an id and visible label. Required fields show an ink asterisk plus a screen-reader
              “(required)” note; optional fields print “(optional)” beside the label.
            </AnatomyCallout>
            <AnatomyCallout index={2} title="Hint and error wiring">
              Hints use <code className="font-bold">&#123;id&#125;-hint</code> and errors use{" "}
              <code className="font-bold">&#123;id&#125;-error</code>. The control gets{" "}
              <code className="font-bold">aria-describedby</code> and <code className="font-bold">aria-invalid</code>{" "}
              while the error paragraph announces via <code className="font-bold">role=&quot;alert&quot;</code>.
            </AnatomyCallout>
            <AnatomyCallout index={3} title="Control surface">
              Shared field classes apply <code className="font-bold">border-2 border-ink bg-surface</code>, square
              corners and a coral border when invalid. Disabled controls use the muted and disabled tokens.
            </AnatomyCallout>
            <AnatomyCallout index={4} title="Select chevron">
              Select wraps a native select with an <code className="font-bold">aria-hidden</code> Lucide chevron so
              native keyboard and screen-reader behavior is preserved.
            </AnatomyCallout>
            <AnatomyCallout index={5} title="Switch semantics">
              Switch renders a button with <code className="font-bold">role=&quot;switch&quot;</code>,{" "}
              <code className="font-bold">aria-checked</code> and a required label. The 60×40 track holds a square knob
              that shifts 24px when on.
            </AnatomyCallout>
            <AnatomyCallout index={6} title="Touch height">
              Inputs, selects and switch tracks are 44px tall or more; textareas grow from a 96px minimum. Labels are
              clickable and focus rings are never removed.
            </AnatomyCallout>
          </ol>
        </div>
      }
      variants={
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <SpecimenTile label="Text input · default" note="border-2 · bg-surface · h-11">
            <Input id="ds-var-input-default" label="Project name" defaultValue="Patient Intake Triage Agent" />
          </SpecimenTile>
          <SpecimenTile label="Text input · hint + required" note="hint id linked through aria-describedby">
            <Input
              id="ds-var-input-hint"
              label="Workspace name"
              required
              defaultValue="Northbeam AI Studio"
              hint="2–40 characters. Shown in the sidebar and printed invoices."
            />
          </SpecimenTile>
          <SpecimenTile label="Text input · error" note="aria-invalid + role=alert error chip">
            <Input
              id="ds-var-input-error"
              label="Work email"
              defaultValue="maya@"
              error="Enter a valid email address like maya@northbeam.studio."
            />
          </SpecimenTile>
          <SpecimenTile label="Text input · disabled" note="Muted fill, disabled border and text tokens">
            <Input id="ds-var-input-disabled" label="Invoice number" defaultValue="INV-2026-014" disabled />
          </SpecimenTile>
          <SpecimenTile label="Select" note="Native select + aria-hidden chevron">
            <Select id="ds-var-select" label="Client org" defaultValue="cli_harbor">
              <option value="cli_kestrel">Kestrel Health</option>
              <option value="cli_harbor">Harbor Freight Systems</option>
              <option value="cli_solis">Solis Commerce</option>
            </Select>
          </SpecimenTile>
          <SpecimenTile label="Textarea" note="min-h-24 · resizable vertically">
            <Textarea
              id="ds-var-textarea"
              label="Milestone note"
              rows={3}
              defaultValue="December retainer covers the intake triage build and QA pass."
            />
          </SpecimenTile>
          <SpecimenTile label="Switch · on" note="role=switch, aria-checked=true">
            <Switch checked={specOn} onCheckedChange={setSpecOn} label="Example switch on" />
            <span className="font-mono text-[11px] font-bold text-fg">On</span>
          </SpecimenTile>
          <SpecimenTile label="Switch · off" note="role=switch, aria-checked=false">
            <Switch checked={specOff} onCheckedChange={setSpecOff} label="Example switch off" />
            <span className="font-mono text-[11px] font-bold text-fg">Off</span>
          </SpecimenTile>
          <SpecimenTile label="Switch · disabled" note="Not focusable; muted fill, no shadow">
            <Switch checked={false} onCheckedChange={setSpecOff} label="Example switch disabled" disabled />
            <span className="font-mono text-[11px] font-bold text-disabled">Disabled</span>
          </SpecimenTile>
        </div>
      }
      sizes={
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <SpecimenTile label="Compact width · max-w-48" note="Short values like codes or initials">
              <Input id="ds-size-narrow" label="Seat code" defaultValue="NB-04" className="max-w-48" />
            </SpecimenTile>
            <SpecimenTile label="Standard width · max-w-72" note="Filter and settings inputs">
              <Input id="ds-size-medium" label="Client contact" defaultValue="Dr. Elena Voss" className="max-w-72" />
            </SpecimenTile>
            <SpecimenTile label="Full width" note="Forms and modal bodies">
              <Input id="ds-size-full" label="Workspace name" defaultValue="Northbeam AI Studio" />
            </SpecimenTile>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <SpecimenTile label="Textarea · rows=2" note="Compact note field">
              <Textarea id="ds-size-rows2" label="Short note" rows={2} />
            </SpecimenTile>
            <SpecimenTile label="Textarea · rows=4" note="Default long-form field">
              <Textarea id="ds-size-rows4" label="Review summary" rows={4} />
            </SpecimenTile>
            <SpecimenTile label="Textarea · rows=6" note="Detailed briefs">
              <Textarea id="ds-size-rows6" label="Discovery notes" rows={6} />
            </SpecimenTile>
          </div>
          <SnippetHint>
            Height scale across controls: icon buttons 40 / 44 / 48px, text and select inputs 44px, switches 60×40px
            track. Inputs do not ship a smaller size because 44px keeps touch targets comfortable.
          </SnippetHint>
        </div>
      }
      states={
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <SpecimenTile label="Default / empty" note="Placeholder is never the label — the label stays visible">
            <Input id="ds-state-empty" label="Reviewer name" placeholder="e.g. Naomi Chen" />
          </SpecimenTile>
          <SpecimenTile label="Filled" note="Text uses text-fg; caret inherits ink accent">
            <Input id="ds-state-filled" label="Client contact" defaultValue="Marcus Bell" />
          </SpecimenTile>
          <SpecimenTile label="Focus preview" note="Focus-visible: 3px accent outline, 2px offset">
            <div className="w-full rounded-none outline-3 outline-offset-2 outline-accent">
              <Input id="ds-state-focus" label="Keyboard focus preview" defaultValue="maya@northbeam.studio" />
            </div>
          </SpecimenTile>
          <SpecimenTile label="Error" note="aria-invalid=true + aria-describedby points to the alert">
            <Input
              id="ds-state-error"
              label="Work email"
              required
              defaultValue="maya@northbeam"
              error="Enter a valid email address like maya@northbeam.studio."
            />
          </SpecimenTile>
          <SpecimenTile label="Disabled" note="Disabled token border, muted fill, not focusable">
            <Input id="ds-state-disabled" label="Seat limit" defaultValue="10 seats" disabled />
          </SpecimenTile>
          <SpecimenTile label="Read only" note="Still focusable and copyable; no validation state">
            <Input id="ds-state-readonly" label="Workspace ID" defaultValue="ws_northbeam" readOnly />
          </SpecimenTile>
        </div>
      }
      matrix={
        <MatrixTable
          caption="Input control matrix"
          columns={["Live specimen", "Recipe", "Notes"]}
          rows={[
            {
              label: "Text input",
              cells: [
                <Input key="specimen" id="ds-matrix-input" label="Email" defaultValue="maya@northbeam.studio" className="max-w-56" />,
                <code key="recipe" className="font-mono text-[11px] text-fg">
                  Input + FieldShell
                </code>,
                "h-11, visible label, hint and error ids wired automatically.",
              ],
              note: "Validate on blur or submit; alert role announces errors.",
            },
            {
              label: "Select",
              cells: [
                <Select key="specimen" id="ds-matrix-select" label="Client" defaultValue="cli_solis" className="max-w-56">
                  <option value="cli_kestrel">Kestrel Health</option>
                  <option value="cli_harbor">Harbor Freight Systems</option>
                  <option value="cli_solis">Solis Commerce</option>
                </Select>,
                <code key="recipe" className="font-mono text-[11px] text-fg">
                  Select + native option list
                </code>,
                "Keeps mobile native pickers and keyboard jump-to-letter behavior.",
              ],
              note: "Custom chevron is aria-hidden and never intercepts clicks.",
            },
            {
              label: "Textarea",
              cells: [
                <Textarea key="specimen" id="ds-matrix-textarea" label="Notes" rows={2} className="max-w-56" placeholder="Add context…" />,
                <code key="recipe" className="font-mono text-[11px] text-fg">
                  Textarea + rows
                </code>,
                "min-h-24 with vertical resize allowed for long prompt notes.",
              ],
              note: "Same field wiring as Input.",
            },
            {
              label: "Switch",
              cells: [
                <div key="specimen" className="flex items-center gap-2">
                  <Switch checked={matrixOn} onCheckedChange={setMatrixOn} label="Matrix switch on" />
                  <Switch checked={matrixOff} onCheckedChange={setMatrixOff} label="Matrix switch off" />
                </div>,
                <code key="recipe" className="font-mono text-[11px] text-fg">
                  role=switch + aria-checked
                </code>,
                "Use for immediate on/off settings such as integrations or reminders.",
              ],
              note: "Label prop is required and read by assistive tech.",
            },
          ]}
        />
      }
    />
  );
}
