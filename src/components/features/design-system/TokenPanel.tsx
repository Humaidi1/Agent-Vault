"use client";

import { useEffect, useState } from "react";
import { Contrast, Ruler } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { useAppState } from "@/providers/AppStateProvider";
import { cn } from "@/lib/cn";

interface ColorTokenRow {
  label: string;
  cssVar: string;
  sampleClass: string;
  usage: string;
  contrast: string;
}

const COLOR_TOKENS: ColorTokenRow[] = [
  {
    label: "Canvas",
    cssVar: "--av-bg",
    sampleClass: "bg-bg text-fg",
    usage: "Page canvas behind the 24px grid.",
    contrast: "Body text-fg and text-sub pass AA.",
  },
  {
    label: "Surface",
    cssVar: "--av-surface",
    sampleClass: "bg-surface text-fg",
    usage: "Cards, tables, modals and drawers.",
    contrast: "Body text-fg and text-sub pass AA.",
  },
  {
    label: "Muted",
    cssVar: "--av-muted",
    sampleClass: "bg-muted text-fg",
    usage: "Wells, table headers and muted cards.",
    contrast: "Body text-fg and text-sub pass AA.",
  },
  {
    label: "Inverse",
    cssVar: "--av-inverse",
    sampleClass: "bg-inverse text-bg",
    usage: "Inverted panels, chips and auth brand block.",
    contrast: "Pair only with text-bg — flips by theme.",
  },
  {
    label: "Ink",
    cssVar: "--av-ink",
    sampleClass: "bg-ink text-bg",
    usage: "Borders, hard shadows, headings, focus contrast.",
    contrast: "Also exposes text-fg and border-ink.",
  },
  {
    label: "Text sub",
    cssVar: "--av-text",
    sampleClass: "bg-bg text-sub",
    usage: "Body copy (text-sub) on bg, surface and muted.",
    contrast: "AA on bg, surface and muted in both themes.",
  },
  {
    label: "Soft",
    cssVar: "--av-soft",
    sampleClass: "bg-bg text-soft",
    usage: "Secondary copy, meta and timestamps.",
    contrast: "AA for secondary meta; never primary controls.",
  },
  {
    label: "Disabled",
    cssVar: "--av-disabled",
    sampleClass: "bg-muted text-fg",
    usage: "Disabled controls and disabled text only.",
    contrast: "Never carries required information.",
  },
  {
    label: "Accent",
    cssVar: "--av-accent",
    sampleClass: "bg-accent text-accent-ink",
    usage: "Primary highlight fill, active nav, focus ring.",
    contrast: "Ink text on accent passes AA in both themes.",
  },
  {
    label: "Accent ink",
    cssVar: "--av-accent-ink",
    sampleClass: "bg-accent text-accent-ink",
    usage: "Text and icons on every accent, cyan, coral, emerald and amber fill.",
    contrast: "Always ink — never white — on bright fills.",
  },
  {
    label: "Cyan",
    cssVar: "--av-cyan",
    sampleClass: "bg-cyan text-accent-ink",
    usage: "Secondary accent, info badges, cache legend.",
    contrast: "Ink text passes AA on the cyan fill.",
  },
  {
    label: "Coral",
    cssVar: "--av-coral",
    sampleClass: "bg-coral text-accent-ink",
    usage: "Danger fills, destructive buttons, overdue states.",
    contrast: "Ink text passes AA on the coral fill.",
  },
  {
    label: "Emerald",
    cssVar: "--av-emerald",
    sampleClass: "bg-emerald text-accent-ink",
    usage: "Success, paid and approved states.",
    contrast: "Ink text passes AA on the emerald fill.",
  },
  {
    label: "Amber",
    cssVar: "--av-amber",
    sampleClass: "bg-amber text-accent-ink",
    usage: "Warnings, pending states and stale markers.",
    contrast: "Ink text passes AA on the amber fill.",
  },
  {
    label: "Ink subtle",
    cssVar: "--av-ink-subtle",
    sampleClass: "bg-bg text-fg",
    usage: "Grid lines and dividers — decorative only.",
    contrast: "Mixed from ink at 18% light / 22% dark.",
  },
  {
    label: "Scrim",
    cssVar: "--av-scrim",
    sampleClass: "bg-scrim text-white-0",
    usage: "Modal and drawer overlays with zero blur.",
    contrast: "Solid ink mixed to 72% at the token layer.",
  },
  {
    label: "White-0",
    cssVar: "--av-white",
    sampleClass: "bg-white-0 text-accent-ink",
    usage: "Print invoice sheet with nested light theme.",
    contrast: "Print-only white surface.",
  },
];

const NON_COLOR_TOKENS: Array<{ cssVar: string; label: string; usage: string }> = [
  { cssVar: "--av-border", label: "border", usage: "Default 2px ink border on every card, control, badge and table." },
  { cssVar: "--av-border-bold", label: "border-bold", usage: "3px emphasis borders on modals, drawers and sticky bars." },
  { cssVar: "--av-radius", label: "radius", usage: "0px everywhere — square corners only." },
  { cssVar: "--av-grid", label: "grid", usage: "24px grid-paper and blueprint tile size." },
  { cssVar: "--av-shadow-sm", label: "shadow-brutal-sm", usage: "3px 3px 0 hard offset for compact controls." },
  { cssVar: "--av-shadow-md", label: "shadow-brutal-md", usage: "5px 5px 0 hard offset for cards and hero panels." },
  { cssVar: "--av-shadow-lg", label: "shadow-brutal-lg", usage: "8px 8px 0 hard offset for modals and drawers." },
  { cssVar: "--av-font-display", label: "font-display", usage: "Black-weight uppercase headings with tight tracking." },
  { cssVar: "--av-font-body", label: "font-body", usage: "System grotesk stack for body copy and controls." },
  { cssVar: "--av-font-mono", label: "font-mono", usage: "Metrics, IDs, token tags, timestamps and status pills." },
];

function readTokens(names: readonly string[]): Record<string, string> {
  if (typeof window === "undefined" || typeof document === "undefined") return {};
  const styles = window.getComputedStyle(document.documentElement);
  const next: Record<string, string> = {};
  for (const name of names) {
    next[name] = styles.getPropertyValue(name).trim() || "not declared";
  }
  return next;
}

const ALL_VARS = [
  ...COLOR_TOKENS.map((token) => token.cssVar),
  ...NON_COLOR_TOKENS.map((token) => token.cssVar),
];

export function TokenPanel() {
  const { theme, accent } = useAppState();
  const [resolved, setResolved] = useState<Record<string, string> | null>(null);

  useEffect(() => {
    const update = () => setResolved(readTokens(ALL_VARS));
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-accent"],
    });
    return () => observer.disconnect();
  }, [theme, accent]);

  return (
    <Card className="flex flex-col gap-5">
      <CardHeader
        title="Token reference"
        description="All color is declared once in src/styles/tokens.css and mapped through @theme inline. Values below are read from CSS custom properties at runtime for the active theme and accent."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">{theme} theme</Badge>
            <Badge tone="outline">{accent} accent</Badge>
          </div>
        }
      />

      <section aria-labelledby="color-tokens-heading" className="flex flex-col gap-3">
        <h3
          id="color-tokens-heading"
          className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-soft"
        >
          <Contrast size={14} strokeWidth={2.5} aria-hidden="true" />
          Color roles · AA text pairings
        </h3>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {COLOR_TOKENS.map((token) => (
            <li key={token.cssVar} className="flex flex-col border-2 border-ink bg-surface shadow-brutal-sm">
              <div
                className={cn(
                  "flex min-h-16 items-center justify-between gap-2 border-b-2 border-ink px-3 py-2.5",
                  token.sampleClass,
                )}
              >
                <span className="font-display text-sm font-black uppercase tracking-tight">{token.label}</span>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wide">fill</span>
              </div>
              <div className="flex flex-1 flex-col gap-1.5 p-3">
                <code className="font-mono text-[11px] font-bold text-fg">{token.cssVar}</code>
                <code className="break-all font-mono text-[10px] leading-relaxed text-sub">
                  {resolved ? resolved[token.cssVar] : "resolving…"}
                </code>
                <p className="mt-0.5 text-xs leading-relaxed text-soft">{token.usage}</p>
                <p className="text-[11px] font-bold leading-snug text-fg">{token.contrast}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="non-color-tokens-heading" className="flex flex-col gap-3">
        <h3
          id="non-color-tokens-heading"
          className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-soft"
        >
          <Ruler size={14} strokeWidth={2.5} aria-hidden="true" />
          Non-color tokens · borders, shadows, type and grid
        </h3>
        <dl className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {NON_COLOR_TOKENS.map((token) => (
            <div key={token.cssVar} className="flex flex-col gap-1 border-2 border-ink bg-bg p-3 sm:flex-row sm:gap-4">
              <div className="sm:w-48 sm:shrink-0">
                <dt className="font-mono text-[11px] font-bold text-fg">{token.cssVar}</dt>
                <dd className="mt-0.5 font-mono text-[10px] uppercase tracking-wide text-soft">{token.label}</dd>
              </div>
              <div className="min-w-0 flex-1">
                <dd className="break-words font-mono text-[11px] leading-relaxed text-sub">
                  {resolved ? resolved[token.cssVar] : "resolving…"}
                </dd>
                <dd className="mt-1 text-xs leading-relaxed text-soft">{token.usage}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      <p className="border-2 border-ink bg-muted px-3 py-2.5 font-mono text-[11px] leading-relaxed text-sub">
        Adding a token means updating four mirrors: tokens.css declarations, the @theme inline map,{" "}
        <code className="font-bold text-fg">tokens/design_tokens.json</code> and the AGENTS.md table — then consuming it
        in a real component. The audit CLI flags any declared semantic token that is never used.
      </p>
    </Card>
  );
}
