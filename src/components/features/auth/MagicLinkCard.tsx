"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, CheckCircle2, Mail, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { LinkButton } from "@/components/ui/LinkButton";
import { useToast } from "@/providers/ToastProvider";

export interface MagicLinkCardProps {
  email: string;
  onUseDifferentEmail?: () => void;
  /** When provided, renders a "Back to sign in" style link instead of a button callback. */
  secondaryHref?: string;
  secondaryLabel?: string;
  continueLabel?: string;
  sentDescription?: ReactNode;
}

/**
 * Simulated magic-link sent state shared by login and signup. Nothing is sent
 * over the network; resend only runs a local cooldown timer.
 */
export function MagicLinkCard({
  email,
  onUseDifferentEmail,
  secondaryHref,
  secondaryLabel,
  continueLabel = "Continue to demo workspace",
  sentDescription,
}: MagicLinkCardProps) {
  const { toast } = useToast();
  const [cooldown, setCooldown] = useState(30);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((current) => (current <= 1 ? 0 : current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const resend = () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    window.setTimeout(() => {
      setResending(false);
      setCooldown(30);
      toast({
        title: "Magic link resent (simulated)",
        description: `No email was sent to ${email}. This demo keeps everything in your browser.`,
        tone: "info",
      });
    }, 600);
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <span
          aria-hidden="true"
          className="inline-flex size-14 items-center justify-center border-2 border-ink bg-accent text-accent-ink shadow-brutal-sm"
        >
          <Mail size={26} strokeWidth={2.5} />
        </span>
        <h1 className="mt-4 font-display text-3xl font-black uppercase leading-[0.95] tracking-tight text-fg sm:text-4xl">
          Check your inbox
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-sub">
          {sentDescription ?? (
            <>
              We simulated a magic link for{" "}
              <strong className="break-all font-bold text-fg">{email}</strong>. In a live product you would open that
              link to finish signing in.
            </>
          )}
        </p>
      </div>

      <div className="border-2 border-ink bg-muted p-3.5">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">Simulated recipient</p>
        <p className="mt-1 break-all font-mono text-xs font-bold text-fg">{email}</p>
        <p className="mt-2 inline-flex items-start gap-2 text-xs leading-relaxed text-sub">
          <CheckCircle2 size={15} strokeWidth={2.5} aria-hidden="true" className="mt-0.5 shrink-0 text-fg" />
          Demo mode: no email is sent and no credentials leave this browser.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Button
          variant="secondary"
          fullWidth
          onClick={resend}
          loading={resending}
          loadingLabel="Resending link…"
          disabled={cooldown > 0 || resending}
          leftIcon={<RefreshCw size={16} strokeWidth={2.5} aria-hidden="true" />}
        >
          Resend link
        </Button>
        <p role="status" aria-live="polite" className="font-mono text-[11px] font-bold uppercase tracking-wide text-soft">
          {cooldown > 0 ? `Resend available in ${cooldown}s` : "Resend available now · local simulation only"}
        </p>
      </div>

      <div className="flex flex-col gap-2 border-t-2 border-ink-subtle pt-4">
        <LinkButton href="/" variant="primary" size="md" className="w-full">
          {continueLabel}
          <ArrowRight size={16} strokeWidth={2.5} aria-hidden="true" />
        </LinkButton>
        {secondaryHref && secondaryLabel ? (
          <LinkButton href={secondaryHref} variant="outline" size="md" className="w-full">
            {secondaryLabel}
          </LinkButton>
        ) : null}
        {onUseDifferentEmail ? (
          <Button variant="ghost" size="sm" fullWidth onClick={onUseDifferentEmail}>
            Use a different email
          </Button>
        ) : null}
      </div>
    </div>
  );
}
