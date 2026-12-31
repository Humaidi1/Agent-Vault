"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";
import { useAppState } from "@/providers/AppStateProvider";
import { DESIGN_SYSTEM_SNIPPETS, type DesignSystemSlug } from "./designSystemSnippets";

const SUB_TABS = [
  { id: "anatomy", label: "Anatomy" },
  { id: "variants", label: "Variants" },
  { id: "sizes", label: "Sizes" },
  { id: "states", label: "States" },
  { id: "matrix", label: "Matrix" },
];

export interface DesignSystemSectionProps {
  slug: DesignSystemSlug;
  index: number;
  name: string;
  summary: string;
  anatomy: ReactNode;
  variants: ReactNode;
  sizes: ReactNode;
  states: ReactNode;
  matrix: ReactNode;
}

export function DesignSystemSection({
  slug,
  index,
  name,
  summary,
  anatomy,
  variants,
  sizes,
  states,
  matrix,
}: DesignSystemSectionProps) {
  const { toast } = useAppState();
  const [tab, setTab] = useState("anatomy");
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyText(DESIGN_SYSTEM_SNIPPETS[slug]);
    if (ok) {
      setCopied(true);
      toast({
        title: "TSX snippet copied",
        description: `${name} usage snippet is on your clipboard with token classes and accessible labels.`,
        tone: "success",
      });
    } else {
      toast({
        title: "Clipboard unavailable",
        description: "Clipboard access was blocked. Copy the snippet from the repository file manually.",
        tone: "error",
      });
    }
  };

  return (
    <section
      id={`ds-${slug}`}
      aria-labelledby={`ds-${slug}-heading`}
      className="flex scroll-mt-36 flex-col gap-4 lg:scroll-mt-24"
    >
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-soft">
              Component {String(index).padStart(2, "0")} / 11
            </p>
            <h2
              id={`ds-${slug}-heading`}
              className="mt-1 font-display text-2xl font-black uppercase leading-tight tracking-tight text-fg"
            >
              {name}
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-sub">{summary}</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopy}
            aria-label={`Copy TSX snippet for ${name}`}
            leftIcon={
              copied ? (
                <Check size={14} strokeWidth={2.5} aria-hidden="true" />
              ) : (
                <Copy size={14} strokeWidth={2.5} aria-hidden="true" />
              )
            }
          >
            {copied ? "Copied TSX" : "Copy TSX"}
          </Button>
        </div>

        <Tabs
          items={SUB_TABS}
          value={tab}
          onChange={setTab}
          ariaLabel={`${name} documentation sections`}
          idPrefix={`ds-${slug}`}
        >
          {tab === "anatomy" ? anatomy : null}
          {tab === "variants" ? variants : null}
          {tab === "sizes" ? sizes : null}
          {tab === "states" ? states : null}
          {tab === "matrix" ? matrix : null}
        </Tabs>
      </Card>
    </section>
  );
}

export function DemoPanel({
  title,
  children,
  className,
  contentClassName,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <div className={cn("border-2 border-ink bg-bg p-4 sm:p-5", className)}>
      {title ? (
        <p className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">{title}</p>
      ) : null}
      <div className={contentClassName}>{children}</div>
    </div>
  );
}

export function SpecimenTile({
  label,
  note,
  children,
  className,
}: {
  label: string;
  note?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-3 border-2 border-ink bg-bg p-4", className)}>
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-fg">{label}</p>
      <div className="flex flex-1 flex-wrap items-center gap-2">{children}</div>
      {note ? <p className="font-mono text-[10px] leading-relaxed text-soft">{note}</p> : null}
    </div>
  );
}

export function AnatomyCallout({
  index,
  title,
  children,
}: {
  index: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="flex items-start gap-3 border-2 border-ink bg-surface p-3">
      <span
        aria-hidden="true"
        className="flex size-7 shrink-0 items-center justify-center border-2 border-ink bg-accent font-mono text-xs font-bold text-accent-ink shadow-brutal-sm"
      >
        {index}
      </span>
      <div className="min-w-0">
        <p className="text-sm font-bold leading-snug text-fg">
          <span className="sr-only">Callout {index}: </span>
          {title}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-sub">{children}</p>
      </div>
    </li>
  );
}

export interface MatrixRow {
  label: string;
  cells: ReactNode[];
  note: string;
}

export function MatrixTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: string[];
  rows: MatrixRow[];
}) {
  return (
    <TableWrap label={caption} tableClassName="min-w-[760px]">
      <THead>
        <tr>
          <TH>Combination</TH>
          {columns.map((column) => (
            <TH key={column}>{column}</TH>
          ))}
          <TH>Notes</TH>
        </tr>
      </THead>
      <TBody>
        {rows.map((row) => (
          <TR key={row.label}>
            <TD>
              <span className="font-mono text-xs font-bold text-fg">{row.label}</span>
            </TD>
            {row.cells.map((cell, cellIndex) => (
              <TD key={cellIndex}>{cell}</TD>
            ))}
            <TD>
              <span className="text-xs leading-relaxed text-sub">{row.note}</span>
            </TD>
          </TR>
        ))}
      </TBody>
    </TableWrap>
  );
}

export function SnippetHint({ children }: { children: ReactNode }) {
  return (
    <p className="border-2 border-ink bg-muted px-3 py-2.5 font-mono text-[11px] leading-relaxed text-sub">
      {children}
    </p>
  );
}
