"use client";

import { useState } from "react";
import {
  Check,
  CreditCard,
  Moon,
  Palette,
  RefreshCcw,
  Save,
  ShieldAlert,
  Sun,
  TriangleAlert,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Progress, type ProgressTone } from "@/components/ui/Progress";
import { useAppState } from "@/providers/AppStateProvider";
import { DEFAULT_BRAND_NAME, planInfo, referenceData } from "@/data/seed";
import { getQuotaStats } from "@/data/selectors";
import { formatDate, formatNumber, formatPercent, formatUsd, initialsOf } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Accent, Theme } from "@/types";

const ACCENT_OPTIONS: Array<{ id: Accent; label: string; swatch: string; note: string }> = [
  {
    id: "lime",
    label: "Acid Lime",
    swatch: "bg-accent text-accent-ink",
    note: "Default accent · bg-accent fill with ink text",
  },
  {
    id: "cyan",
    label: "Electric Cyan",
    swatch: "bg-cyan text-accent-ink",
    note: "Secondary accent · bg-cyan fill with ink text",
  },
  {
    id: "amber",
    label: "Amber",
    swatch: "bg-amber text-accent-ink",
    note: "Warm alert accent · bg-amber fill with ink text",
  },
];

const THEME_OPTIONS: Array<{ id: Theme; label: string; description: string }> = [
  { id: "light", label: "Light", description: "Warm paper canvas, ink borders, light cards." },
  { id: "dark", label: "Dark", description: "Blueprint grid canvas with bone ink and dark cards." },
];

export function SettingsScreen() {
  const { state, accent } = useAppState();
  // Remount the draft form whenever saved branding/appearance changes so local
  // draft state stays in sync without setState-in-effect.
  return <SettingsForm key={`${state.brandName}|${accent}`} />;
}

function SettingsForm() {
  const { state, accent, theme, setTheme, saveBranding, resetWorkspace, hydrated, toast } = useAppState();

  const [draftName, setDraftName] = useState(state.brandName);
  const [draftAccent, setDraftAccent] = useState<Accent>(accent);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [attempted, setAttempted] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  const validateName = (value: string): string | undefined => {
    const trimmed = value.trim();
    if (trimmed.length < 2) return "Workspace name must be at least 2 characters.";
    if (trimmed.length > 40) return "Workspace name must be 40 characters or fewer.";
    return undefined;
  };

  const dirty = draftName.trim() !== state.brandName || draftAccent !== accent;
  const previewName = draftName.trim().length > 0 ? draftName.trim() : "Workspace";
  const previewInitials = initialsOf(previewName);

  const handleNameChange = (value: string) => {
    setDraftName(value);
    if (attempted) setNameError(validateName(value));
  };

  const handleSaveBranding = () => {
    setAttempted(true);
    const error = validateName(draftName);
    setNameError(error);
    if (error) return;
    const trimmed = draftName.trim();
    saveBranding({ brandName: trimmed, accent: draftAccent });
    const accentLabel = ACCENT_OPTIONS.find((entry) => entry.id === draftAccent)?.label ?? draftAccent;
    toast({
      title: "Branding saved",
      description: `Workspace name set to “${trimmed}” with ${accentLabel} accent. Audit event appended.`,
      tone: "success",
    });
  };

  const handleDiscard = () => {
    setDraftName(state.brandName);
    setDraftAccent(accent);
    setNameError(undefined);
    setAttempted(false);
    toast({
      title: "Changes discarded",
      description: "Branding form reset to the saved workspace name and accent.",
      tone: "info",
    });
  };

  const quota = getQuotaStats(referenceData.usageEvents);
  const quotaTone: ProgressTone = quota.percentUsed > 95 ? "coral" : quota.percentUsed > 80 ? "amber" : "accent";
  const quotaWarning = quota.percentUsed > 80;

  const resetReady = confirmText === "RESET WORKSPACE";

  const handleReset = () => {
    if (!resetReady) return;
    resetWorkspace();
    setConfirmText("");
    setDraftName(DEFAULT_BRAND_NAME);
    setDraftAccent("lime");
    setNameError(undefined);
    setAttempted(false);
  };

  return (
    <>
      <PageHeader
        eyebrow="Admin · /settings"
        title="Workspace settings"
        description="Branding, accent, appearance, plan quota and the danger-zone reset for this browser-only demo workspace. Changes save to localStorage and never leave this device."
      />

      <Card className="flex flex-col gap-5">
        <CardHeader
          title="Branding & accent"
          description="Rename the workspace and choose its accent fill. The live preview updates immediately; Save branding applies it everywhere."
          action={
            <Badge tone={dirty ? "amber" : "neutral"}>{dirty ? "Unsaved changes" : "No unsaved changes"}</Badge>
          }
        />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <Input
              id="settings-brand-name"
              label="Workspace / brand name"
              required
              value={draftName}
              error={nameError}
              hint="2–40 characters. Shown in the sidebar workspace plate, topbar and printed invoices."
              maxLength={60}
              onChange={(event) => handleNameChange(event.target.value)}
              onBlur={() => {
                if (attempted) setNameError(validateName(draftName));
              }}
            />

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-fg">
                Accent color
              </legend>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {ACCENT_OPTIONS.map((option) => {
                  const selected = draftAccent === option.id;
                  return (
                    <label
                      key={option.id}
                      className={cn(
                        "flex cursor-pointer flex-col gap-2 border-2 border-ink p-3 shadow-brutal-sm",
                        selected ? "bg-surface outline-3 outline-offset-2 outline-ink" : "bg-bg hover:bg-muted",
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span
                          data-accent={option.id}
                          className={cn(
                            "inline-flex h-8 flex-1 items-center justify-center border-2 border-ink font-mono text-[11px] font-black uppercase tracking-wide",
                            option.swatch,
                          )}
                        >
                          AA
                        </span>
                        <input
                          type="radio"
                          name="settings-accent"
                          value={option.id}
                          checked={selected}
                          onChange={() => setDraftAccent(option.id)}
                          className="size-4 shrink-0 accent-accent"
                          aria-label={`${option.label} accent`}
                        />
                      </span>
                      <span className="font-display text-xs font-black uppercase tracking-tight text-fg">
                        {option.label}
                      </span>
                      <span className="text-[11px] leading-snug text-soft">{option.note} · passes AA with ink text</span>
                    </label>
                  );
                })}
              </div>
              <p className="text-xs leading-relaxed text-soft">
                Accent fills always pair with ink text (<code className="font-mono font-bold">text-accent-ink</code>) so
                contrast passes WCAG AA in light and dark themes.
              </p>
            </fieldset>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                onClick={handleSaveBranding}
                leftIcon={<Save size={16} strokeWidth={2.5} aria-hidden="true" />}
              >
                Save branding
              </Button>
              <Button
                variant="secondary"
                onClick={handleDiscard}
                disabled={!dirty && !nameError}
                leftIcon={<RefreshCcw size={15} strokeWidth={2.5} aria-hidden="true" />}
              >
                Discard changes
              </Button>
            </div>
          </div>

          <section aria-labelledby="brand-preview-heading" className="flex flex-col gap-2">
            <h3
              id="brand-preview-heading"
              className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-soft"
            >
              Live preview · unsaved draft
            </h3>
            <div
              data-accent={draftAccent}
              className="flex flex-col gap-4 border-[3px] border-ink bg-bg p-4 shadow-brutal-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-ink bg-surface p-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-10 shrink-0 items-center justify-center border-2 border-ink bg-accent font-display text-sm font-black text-accent-ink shadow-brutal-sm">
                    {previewInitials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-black uppercase leading-tight tracking-tight text-fg">
                      {previewName}
                    </p>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Client portal</p>
                  </div>
                </div>
                <span className="inline-flex items-center border-2 border-ink bg-muted px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide text-fg">
                  {planInfo.name} plan
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-10 items-center border-2 border-ink bg-accent px-3 font-mono text-xs font-bold uppercase tracking-wide text-accent-ink shadow-brutal-sm">
                  Primary action
                </span>
                <span className="inline-flex h-10 items-center border-2 border-ink bg-surface px-3 font-mono text-xs font-bold uppercase tracking-wide text-fg shadow-brutal-sm">
                  Secondary
                </span>
                <Badge tone="accent" className="h-8 px-2.5">
                  Active badge
                </Badge>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink-subtle pt-3">
                <p className="font-mono text-[10px] uppercase tracking-wide text-soft">
                  Sidebar plate · topbar · invoices · charts all read this name and accent
                </p>
                <span className="inline-flex size-6 items-center justify-center border-2 border-ink bg-accent text-accent-ink">
                  <Palette size={13} strokeWidth={2.5} aria-hidden="true" />
                </span>
              </div>
            </div>
          </section>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <CardHeader
            title="Appearance"
            description="Switch between the warm paper canvas and the dark blueprint grid. Theme is stored in this browser only."
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="group" aria-label="Theme">
            {THEME_OPTIONS.map((option) => {
              const active = theme === option.id;
              const Icon = option.id === "light" ? Sun : Moon;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(option.id)}
                  className={cn(
                    "flex flex-col gap-3 border-2 border-ink p-3 text-left shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
                    active ? "bg-surface outline-3 outline-offset-2 outline-ink" : "bg-bg hover:bg-muted",
                  )}
                >
                  <div
                    data-theme={option.id}
                    className="flex h-24 w-full flex-col justify-between border-2 border-ink bg-bg p-2.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="size-4 border-2 border-ink bg-accent" />
                      <span className="size-4 border-2 border-ink bg-surface" />
                      <span className="size-4 border-2 border-ink bg-muted" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="h-2.5 w-3/4 border border-ink bg-fg" />
                      <span className="h-2.5 w-1/2 border border-ink bg-muted" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-display text-sm font-black uppercase tracking-tight text-fg">
                      <Icon size={16} strokeWidth={2.5} aria-hidden="true" />
                      {option.label}
                    </span>
                    {active ? (
                      <span className="inline-flex size-6 items-center justify-center border-2 border-ink bg-accent text-accent-ink">
                        <Check size={14} strokeWidth={3} aria-hidden="true" />
                        <span className="sr-only">Selected theme</span>
                      </span>
                    ) : null}
                  </div>
                  <span className="text-xs leading-relaxed text-sub">{option.description}</span>
                </button>
              );
            })}
          </div>
          <p className="border-2 border-ink bg-muted px-3 py-2 font-mono text-[11px] leading-relaxed text-sub">
            Theme is stored in this browser only. The topbar toggle and this picker stay in sync; the pre-paint script
            applies your choice before the first frame.
          </p>
        </Card>

        <Card className="flex flex-col gap-4">
          <CardHeader
            title="Plan & quota"
            description="Seeded Pro Agency plan and December 2026 token quota, computed from the same usage events as the Usage screen."
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-ink bg-muted p-4">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center border-2 border-ink bg-accent text-accent-ink shadow-brutal-sm">
                <CreditCard size={20} strokeWidth={2.5} aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-lg font-black uppercase leading-tight tracking-tight text-fg">
                  {planInfo.name}
                </p>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wide text-soft">
                  {formatUsd(planInfo.priceUsd)}/mo · seeded demo plan
                </p>
              </div>
            </div>
            <Badge tone="emerald">Active</Badge>
          </div>

          <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="border-2 border-ink bg-bg p-3">
              <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Renews</dt>
              <dd className="mt-1 font-mono text-sm font-bold text-fg">{formatDate(planInfo.renewsOn)}</dd>
            </div>
            <div className="border-2 border-ink bg-bg p-3">
              <dt className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wide text-soft">
                <Users size={12} strokeWidth={2.5} aria-hidden="true" />
                Seats used
              </dt>
              <dd className="mt-1 font-mono text-sm font-bold text-fg">{state.members.length} seats</dd>
            </div>
            <div className="border-2 border-ink bg-bg p-3">
              <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Client orgs</dt>
              <dd className="mt-1 font-mono text-sm font-bold text-fg">{referenceData.clients.length} orgs</dd>
            </div>
          </dl>

          <div className="flex flex-col gap-2 border-2 border-ink bg-surface p-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-soft">
                  December 2026 token quota
                </p>
                <p className="mt-1 font-display text-xl font-black uppercase leading-none tracking-tight text-fg">
                  {formatPercent(quota.percentUsed)}
                </p>
              </div>
              <p className="font-mono text-[11px] font-bold text-sub">
                {formatNumber(quota.usedTokens)} / {formatNumber(quota.quotaTokens)} tokens
              </p>
            </div>
            <Progress
              value={quota.percentUsed}
              label="December 2026 token quota used"
              tone={quotaTone}
              size="lg"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-soft">
              <span>{formatNumber(quota.remainingTokens)} tokens remaining</span>
              <span>Resets {formatDate(quota.resetsOn)}</span>
            </div>
            {quotaWarning ? (
              <p className="inline-flex items-start gap-2 border-2 border-ink bg-amber px-3 py-2 font-mono text-[11px] font-bold leading-relaxed text-accent-ink">
                <TriangleAlert size={14} strokeWidth={2.5} aria-hidden="true" className="mt-0.5 shrink-0" />
                Above 80% of the monthly quota. Prompt caching or moving batch jobs past the reset date keeps this in
                check.
              </p>
            ) : (
              <p className="font-mono text-[11px] leading-relaxed text-soft">
                Usage is under the 80% warning threshold. The meter turns amber above 80% and coral above 95%.
              </p>
            )}
          </div>

          <p className="font-mono text-[11px] leading-relaxed text-soft">
            Plan and billing are mocked for this demo. No card is charged and no subscription service is contacted.
          </p>
        </Card>
      </div>

      <section
        aria-labelledby="danger-zone-heading"
        className="flex flex-col gap-4 border-[3px] border-coral bg-surface p-4 shadow-brutal-md sm:p-5"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center border-2 border-ink bg-coral text-accent-ink shadow-brutal-sm">
            <ShieldAlert size={20} strokeWidth={2.5} aria-hidden="true" />
          </span>
          <div>
            <h2
              id="danger-zone-heading"
              className="font-display text-xl font-black uppercase tracking-tight text-fg sm:text-2xl"
            >
              Danger zone · Reset demo data
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-sub">
              Reset clears both local storage keys and restores the seeded Northbeam AI Studio workspace: projects and
              deliverables, approvals and comments, invoices, members and invites, API key records, integrations and
              webhook deliveries, audit events, branding, accent and theme (back to Light + Acid Lime). Nothing here is
              real customer data, and nothing leaves this browser.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[minmax(0,420px)_auto]">
          <Input
            id="settings-reset-confirm"
            label="Type RESET WORKSPACE to confirm"
            value={confirmText}
            placeholder="RESET WORKSPACE"
            autoComplete="off"
            spellCheck={false}
            hint="Exact match required — case-sensitive, no leading or trailing spaces."
            onChange={(event) => setConfirmText(event.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="danger"
              disabled={!resetReady || !hydrated}
              onClick={handleReset}
              leftIcon={<RefreshCcw size={16} strokeWidth={2.5} aria-hidden="true" />}
            >
              Reset workspace
            </Button>
            {confirmText.length > 0 && !resetReady ? (
              <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-sub">
                Text does not match yet
              </span>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
