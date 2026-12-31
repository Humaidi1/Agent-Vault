"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { useAppState } from "@/providers/AppStateProvider";
import { cn } from "@/lib/cn";
import { TokenPanel } from "./TokenPanel";
import { DESIGN_SYSTEM_INDEX, type DesignSystemSlug } from "./designSystemSnippets";
import { BadgesSection, ButtonsSection, CardsSection, InputsSection } from "./SectionsFoundation";
import {
  ChartsSection,
  DrawersSection,
  ModalsSection,
  SlidersSection,
  TablesSection,
  TabsSection,
  ToastsSection,
} from "./SectionsRemaining";

const TOKEN_SUMMARY = [
  { label: "Display", value: "Archivo Black stack" },
  { label: "Body", value: "Space Grotesk stack" },
  { label: "Mono", value: "JetBrains Mono stack" },
  { label: "Border", value: "2px · bold 3px" },
  { label: "Shadow", value: "3px / 5px / 8px hard" },
  { label: "Radius", value: "0px" },
];

function IndexLink({
  slug,
  label,
  index,
  active,
  onSelect,
  compact,
}: {
  slug: DesignSystemSlug;
  label: string;
  index: number;
  active: boolean;
  onSelect: (slug: DesignSystemSlug) => void;
  compact?: boolean;
}) {
  return (
    <a
      href={`#ds-${slug}`}
      onClick={() => onSelect(slug)}
      aria-current={active ? "location" : undefined}
      className={cn(
        "flex h-10 items-center gap-2 border-2 border-ink px-2.5 font-mono text-[11px] font-bold uppercase tracking-wide shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
        active ? "bg-accent text-accent-ink" : "bg-bg text-fg hover:bg-muted",
        compact ? "shrink-0 whitespace-nowrap" : "xl:w-full",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-6 shrink-0 items-center justify-center border-2 border-ink text-[10px] font-bold",
          active ? "bg-surface text-fg" : "bg-accent text-accent-ink",
        )}
      >
        {String(index + 1).padStart(2, "0")}
      </span>
      <span className="whitespace-nowrap">{label}</span>
    </a>
  );
}

export function DesignSystemScreen() {
  const { theme, accent } = useAppState();
  const [activeSlug, setActiveSlug] = useState<DesignSystemSlug>("buttons");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const sections = DESIGN_SYSTEM_INDEX.map((entry) => document.getElementById(`ds-${entry.slug}`)).filter(
      (element): element is HTMLElement => element !== null,
    );
    if (sections.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (!visible) return;
        const slug = visible.target.id.replace("ds-", "") as DesignSystemSlug;
        if (DESIGN_SYSTEM_INDEX.some((entry) => entry.slug === slug)) setActiveSlug(slug);
      },
      { rootMargin: "-140px 0px -62% 0px", threshold: 0 },
    );
    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Reference · 11 primitives"
        title="Design System"
        description={
          <>
            Neo-Brutalist building blocks for AgentVault: 2px ink borders, square corners, hard offset shadows, local
            font stacks and WCAG AA token pairings. Every specimen below is a live component from this repository with
            a copyable TSX snippet.
          </>
        }
        actions={
          <>
            <Badge tone="accent">{theme} theme</Badge>
            <Badge tone="outline">{accent} accent</Badge>
            <Badge tone="inverse">11 components · 55 panels</Badge>
          </>
        }
      />

      <ul aria-label="Token summary" className="flex flex-wrap gap-2">
        {TOKEN_SUMMARY.map((item) => (
          <li
            key={item.label}
            className="inline-flex items-center gap-2 border-2 border-ink bg-surface px-2.5 py-1.5 shadow-brutal-sm"
          >
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-soft">{item.label}</span>
            <span className="font-mono text-[11px] font-bold text-fg">{item.value}</span>
          </li>
        ))}
      </ul>

      <TokenPanel />

      <nav
        aria-label="Design system section index"
        className="sticky top-16 z-20 -mx-4 border-y-2 border-ink bg-bg px-4 py-2 sm:-mx-6 sm:px-6 xl:hidden"
      >
        <ol className="flex gap-2 overflow-x-auto pb-1">
          {DESIGN_SYSTEM_INDEX.map((entry, index) => (
            <li key={entry.slug}>
              <IndexLink
                slug={entry.slug}
                label={entry.name}
                index={index}
                active={activeSlug === entry.slug}
                onSelect={setActiveSlug}
                compact
              />
            </li>
          ))}
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[240px_minmax(0,1fr)]">
        <aside aria-label="Design system component index" className="hidden min-w-0 xl:sticky xl:top-24 xl:block xl:self-start">
          <Card className="flex flex-col gap-3">
            <CardHeader
              title="Index"
              description="Jump to a primitive. Each section has Anatomy, Variants, Sizes, States and Matrix tabs."
            />
            <nav aria-label="Design system sections">
              <ol className="flex flex-col gap-2">
                {DESIGN_SYSTEM_INDEX.map((entry, index) => (
                  <li key={entry.slug}>
                    <IndexLink
                      slug={entry.slug}
                      label={entry.name}
                      index={index}
                      active={activeSlug === entry.slug}
                      onSelect={setActiveSlug}
                    />
                  </li>
                ))}
              </ol>
            </nav>
            <p className="border-2 border-ink bg-muted px-3 py-2.5 font-mono text-[10px] leading-relaxed text-sub">
              Primitives live in <span className="font-bold text-fg">src/components/ui</span>; charts in{" "}
              <span className="font-bold text-fg">src/components/charts</span>. Screens compose them without
              re-implementing styles.
            </p>
          </Card>
        </aside>

        <div className="flex min-w-0 flex-col gap-6">
          <ButtonsSection />
          <BadgesSection />
          <CardsSection />
          <InputsSection />
          <TabsSection />
          <ModalsSection />
          <DrawersSection />
          <TablesSection />
          <ToastsSection />
          <SlidersSection />
          <ChartsSection />
        </div>
      </div>
    </div>
  );
}
