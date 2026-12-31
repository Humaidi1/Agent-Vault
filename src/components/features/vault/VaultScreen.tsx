"use client";

import { useMemo, useState } from "react";
import { BookOpen, Copy, Eye, Filter, Library, Search, Tag, X } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { useAppState } from "@/providers/AppStateProvider";
import { referenceData } from "@/data/seed";
import { filterPrompts, getPromptTags } from "@/data/selectors";
import { copyText } from "@/lib/clipboard";
import { formatDate, formatNumber } from "@/lib/format";
import { cn } from "@/lib/cn";
import { PROMPT_CATEGORY_LABEL, PROMPT_KIND_TONE } from "@/lib/status";
import type { PromptAsset, PromptCategory } from "@/types";

const CATEGORIES: Array<PromptCategory | "all"> = ["all", "system", "onboarding", "research", "proposal", "email"];

export function VaultScreen() {
  const { toast } = useAppState();
  const prompts = referenceData.prompts;

  const [category, setCategory] = useState<PromptCategory | "all">("all");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [previewId, setPreviewId] = useState<string | null>(null);

  const allTags = useMemo(() => getPromptTags(prompts), [prompts]);
  const filtered = useMemo(
    () => filterPrompts(prompts, { category, tags: selectedTags, query }),
    [prompts, category, selectedTags, query],
  );

  const lastUpdated = useMemo(
    () => prompts.reduce((latest, prompt) => (prompt.updatedAt > latest ? prompt.updatedAt : latest), prompts[0]?.updatedAt ?? ""),
    [prompts],
  );

  const promptCount = prompts.filter((prompt) => prompt.kind === "prompt").length;
  const assetCount = prompts.length - promptCount;

  const categoryTabs = CATEGORIES.map((entry) => ({
    id: entry,
    label: entry === "all" ? "All" : PROMPT_CATEGORY_LABEL[entry],
    count: entry === "all" ? prompts.length : prompts.filter((prompt) => prompt.category === entry).length,
  }));

  const filtersActive = category !== "all" || selectedTags.length > 0 || query.trim() !== "";
  const clearFilters = () => {
    setCategory("all");
    setSelectedTags([]);
    setQuery("");
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((current) => (current.includes(tag) ? current.filter((entry) => entry !== tag) : [...current, tag]));
  };

  const copyPrompt = async (prompt: PromptAsset) => {
    const ok = await copyText(prompt.content);
    if (ok) {
      toast({
        title: `Copied '${prompt.title}' to clipboard`,
        description: `${prompt.version} · ${formatNumber(prompt.estimatedTokens)} estimated tokens copied in full.`,
        tone: "success",
      });
    } else {
      toast({
        title: "Clipboard unavailable",
        description: "Open the preview drawer and select the text manually to copy it.",
        tone: "error",
      });
    }
  };

  const previewPrompt = previewId ? prompts.find((prompt) => prompt.id === previewId) ?? null : null;

  return (
    <>
      <PageHeader
        eyebrow="Workspace · /vault"
        title="Prompt & asset library"
        description="Reusable system prompts, onboarding playbooks, research briefs and proposal assets for the agency. Copy any item in full or inspect it in a readable preview drawer."
      />

      <section aria-label="Vault stats" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total items", value: String(prompts.length), context: `${promptCount} prompts · ${assetCount} assets` },
          { label: "Categories", value: String(CATEGORIES.length - 1), context: "System, onboarding, research, proposal, email" },
          { label: "Tags", value: String(allTags.length), context: "Filterable across every item" },
          { label: "Last updated", value: formatDate(lastUpdated), context: "Seed library snapshot" },
        ].map((stat) => (
          <Card key={stat.label} className="flex flex-col gap-1.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">{stat.label}</p>
            <p className="font-mono text-lg font-bold leading-tight text-fg sm:text-xl">{stat.value}</p>
            <p className="text-[11px] leading-relaxed text-soft">{stat.context}</p>
          </Card>
        ))}
      </section>

      <Card className="flex flex-col gap-4">
        <Input
          id="vault-search"
          label="Search library"
          type="search"
          value={query}
          placeholder="Search title, description, tags or prompt content…"
          onChange={(event) => setQuery(event.target.value)}
        />
        <Tabs
          items={categoryTabs}
          value={category}
          onChange={(value) => setCategory(value as PromptCategory | "all")}
          ariaLabel="Filter library by category"
        />
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-soft">
              <Tag size={13} strokeWidth={2.5} aria-hidden="true" />
              Tags · any match · multi-select
            </p>
            {selectedTags.length > 0 ? (
              <button
                type="button"
                onClick={() => setSelectedTags([])}
                className="inline-flex h-9 items-center gap-1.5 border-2 border-ink bg-surface px-2.5 font-mono text-[11px] font-bold uppercase tracking-wide text-fg shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
              >
                <X size={13} strokeWidth={2.5} aria-hidden="true" />
                Clear tags
              </button>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by tags">
            {allTags.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTag(tag)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 border-2 border-ink px-2.5 font-mono text-[11px] font-bold lowercase tracking-wide shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
                    active ? "bg-accent text-accent-ink" : "bg-surface text-fg",
                  )}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink-subtle pt-3">
          <p role="status" aria-live="polite" className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wide text-sub">
            <Filter size={13} strokeWidth={2.5} aria-hidden="true" />
            Showing {filtered.length} of {prompts.length} items
          </p>
          {filtersActive ? (
            <Button
              variant="outline"
              size="sm"
              onClick={clearFilters}
              leftIcon={<X size={14} strokeWidth={2.5} aria-hidden="true" />}
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No library items match"
          description="Nothing matches this category, tag combination or search term. Clear filters to restore all twelve prompts and assets."
          icon={Search}
          action={
            <Button variant="primary" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((prompt) => (
            <li key={prompt.id}>
              <Card className="flex h-full flex-col gap-3" padded>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">
                    {PROMPT_CATEGORY_LABEL[prompt.category]}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={PROMPT_KIND_TONE[prompt.kind]}>
                      {prompt.kind === "prompt" ? "Prompt" : "Asset"}
                    </Badge>
                    <Badge tone="outline">{prompt.version}</Badge>
                  </div>
                </div>
                <div>
                  <h2 className="font-display text-lg font-black uppercase leading-tight tracking-tight text-fg">
                    {prompt.title}
                  </h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-sub">{prompt.description}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {prompt.tags.map((tag) => (
                    <span
                      key={tag}
                      className="border-2 border-ink bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold lowercase tracking-wide text-fg"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex flex-col gap-3 border-t-2 border-ink-subtle pt-3">
                  <p className="font-mono text-[10px] uppercase tracking-wide text-soft">
                    Updated {formatDate(prompt.updatedAt)} · ~{formatNumber(prompt.estimatedTokens)} tokens
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => copyPrompt(prompt)}
                      aria-label={`Copy full content of ${prompt.title}`}
                      leftIcon={<Copy size={14} strokeWidth={2.5} aria-hidden="true" />}
                    >
                      Copy
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setPreviewId(prompt.id)}
                      aria-label={`View ${prompt.title}`}
                      leftIcon={<Eye size={14} strokeWidth={2.5} aria-hidden="true" />}
                    >
                      View
                    </Button>
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Drawer
        open={previewPrompt !== null}
        onClose={() => setPreviewId(null)}
        title={previewPrompt?.title ?? "Library item"}
        eyebrow={
          previewPrompt
            ? `${PROMPT_CATEGORY_LABEL[previewPrompt.category]} · ${previewPrompt.kind === "prompt" ? "Prompt" : "Asset"} · ${previewPrompt.version}`
            : undefined
        }
        footer={
          previewPrompt ? (
            <>
              <Button variant="secondary" onClick={() => setPreviewId(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => copyPrompt(previewPrompt)}
                leftIcon={<Copy size={15} strokeWidth={2.5} aria-hidden="true" />}
              >
                Copy full content
              </Button>
            </>
          ) : undefined
        }
      >
        {previewPrompt ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm leading-relaxed text-sub">{previewPrompt.description}</p>
            <dl className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="border-2 border-ink bg-muted p-2.5">
                <dt className="font-bold uppercase tracking-wide text-soft">Updated</dt>
                <dd className="mt-1 font-bold text-fg">{formatDate(previewPrompt.updatedAt)}</dd>
              </div>
              <div className="border-2 border-ink bg-muted p-2.5">
                <dt className="font-bold uppercase tracking-wide text-soft">Est. tokens</dt>
                <dd className="mt-1 font-bold text-fg">{formatNumber(previewPrompt.estimatedTokens)}</dd>
              </div>
              <div className="col-span-2 border-2 border-ink bg-muted p-2.5">
                <dt className="font-bold uppercase tracking-wide text-soft">Tags</dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {previewPrompt.tags.map((tag) => (
                    <Badge key={tag} tone="outline">
                      #{tag}
                    </Badge>
                  ))}
                </dd>
              </div>
            </dl>
            <section aria-labelledby="vault-content-heading" className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3
                  id="vault-content-heading"
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-soft"
                >
                  <BookOpen size={14} strokeWidth={2.5} aria-hidden="true" />
                  Full content
                </h3>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wide text-soft">
                  <Library size={12} strokeWidth={2.5} aria-hidden="true" />
                  {previewPrompt.id}
                </span>
              </div>
              <pre className="max-h-[52vh] overflow-auto whitespace-pre-wrap break-words border-2 border-ink bg-muted p-4 font-mono text-xs leading-relaxed text-fg">
                {previewPrompt.content}
              </pre>
            </section>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
