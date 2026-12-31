"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Building2, Eye, EyeOff, ShieldCheck, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/providers/ToastProvider";
import { MagicLinkCard } from "./MagicLinkCard";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface SignupErrors {
  fullName?: string;
  email?: string;
  company?: string;
  password?: string;
}

export function SignupScreen() {
  const { toast } = useToast();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<SignupErrors>({});
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedCompany = company.trim();

    const nextErrors: SignupErrors = {
      fullName:
        trimmedName.length < 2 ? "Enter your full name (at least 2 characters)." : undefined,
      email: !trimmedEmail
        ? "Work email is required."
        : !EMAIL_PATTERN.test(trimmedEmail)
          ? "Enter a valid work email like maya@northbeam.studio."
          : undefined,
      company:
        trimmedCompany.length < 2
          ? "Company or workspace name must be at least 2 characters."
          : trimmedCompany.length > 40
            ? "Keep the workspace name to 40 characters or fewer."
            : undefined,
      password: password.length < 8 ? "Password must be at least 8 characters." : undefined,
    };

    setErrors(nextErrors);
    if (nextErrors.fullName || nextErrors.email || nextErrors.company || nextErrors.password) return;

    setPending(true);
    window.setTimeout(() => {
      setPending(false);
      setSentTo(trimmedEmail);
      toast({
        title: "Simulated magic link created",
        description: `No email was sent to ${trimmedEmail}. Continue into the Northbeam AI Studio demo workspace to explore.`,
        tone: "success",
      });
    }, 850);
  };

  return (
    <div className="flex flex-col gap-5">
      <Card shadow="md" className="p-5 sm:p-7">
        {sentTo ? (
          <MagicLinkCard
            email={sentTo}
            onUseDifferentEmail={() => setSentTo(null)}
            secondaryHref="/login"
            secondaryLabel="Back to sign in"
            sentDescription={
              <>
                Your workspace request for{" "}
                <strong className="break-all font-bold text-fg">{sentTo}</strong> is simulated — we would send a magic
                link to verify this address. Nothing was created and no email left this browser.
              </>
            }
          />
        ) : (
          <div className="flex flex-col gap-5">
            <div>
              <p className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-soft">
                <span aria-hidden="true" className="inline-block size-2.5 border border-ink bg-accent" />
                Start a demo workspace
              </p>
              <h1 className="mt-2 font-display text-3xl font-black uppercase leading-[0.95] tracking-tight text-fg sm:text-4xl">
                Create your workspace
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-sub">
                Tell us who is working in AgentVault. Submitting validates the form, then simulates sending a magic
                link — the demo workspace stays pre-seeded with Northbeam AI Studio data.
              </p>
            </div>

            <form className="flex flex-col gap-4" noValidate onSubmit={submit}>
              <Input
                id="signup-name"
                name="name"
                type="text"
                label="Full name"
                autoComplete="name"
                required
                value={fullName}
                error={errors.fullName}
                placeholder="Maya Okafor"
                onChange={(event) => {
                  setFullName(event.target.value);
                  if (errors.fullName) setErrors((current) => ({ ...current, fullName: undefined }));
                }}
              />
              <Input
                id="signup-email"
                name="email"
                type="email"
                label="Work email"
                autoComplete="email"
                required
                value={email}
                error={errors.email}
                placeholder="maya@northbeam.studio"
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (errors.email) setErrors((current) => ({ ...current, email: undefined }));
                }}
              />
              <Input
                id="signup-company"
                name="company"
                type="text"
                label="Company / workspace name"
                autoComplete="organization"
                required
                value={company}
                error={errors.company}
                hint="2–40 characters. Shown in the sidebar and on printed invoices."
                placeholder="Northbeam AI Studio"
                onChange={(event) => {
                  setCompany(event.target.value);
                  if (errors.company) setErrors((current) => ({ ...current, company: undefined }));
                }}
              />
              <Input
                id="signup-password"
                name="password"
                type={showPassword ? "text" : "password"}
                label="Password"
                autoComplete="new-password"
                required
                value={password}
                error={errors.password}
                hint="At least 8 characters. Never stored or sent — this is a demo form."
                placeholder="8+ characters"
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (errors.password) setErrors((current) => ({ ...current, password: undefined }));
                }}
                labelAside={
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    aria-controls="signup-password"
                    className="inline-flex h-8 items-center gap-1.5 border-2 border-ink bg-bg px-2 font-mono text-[10px] font-bold uppercase tracking-wide text-fg shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
                  >
                    {showPassword ? (
                      <EyeOff size={13} strokeWidth={2.5} aria-hidden="true" />
                    ) : (
                      <Eye size={13} strokeWidth={2.5} aria-hidden="true" />
                    )}
                    {showPassword ? "Hide" : "Show"}
                  </button>
                }
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={pending}
                loadingLabel="Creating workspace…"
                disabled={pending}
                leftIcon={<UserPlus size={17} strokeWidth={2.5} aria-hidden="true" />}
              >
                Create workspace
              </Button>
            </form>

            <p className="inline-flex items-start gap-2 border-2 border-ink bg-muted px-3 py-2.5 text-xs leading-relaxed text-sub">
              <ShieldCheck size={15} strokeWidth={2.5} aria-hidden="true" className="mt-0.5 shrink-0 text-fg" />
              <span>
                Demo mode: no account or workspace is created, no email is sent and no credentials leave this browser.
                No terms checkbox — just explore the seeded Northbeam AI Studio data.
              </span>
            </p>
          </div>
        )}
      </Card>

      <p className="text-center text-sm text-sub">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-bold text-fg underline decoration-2 underline-offset-4 hover:bg-accent hover:text-accent-ink"
        >
          Sign in
        </Link>
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 border-2 border-ink bg-surface px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wide text-fg">
          <Building2 size={12} strokeWidth={2.5} aria-hidden="true" />
          Seeded workspace · 3 client orgs
        </span>
        <span className="inline-flex items-center border-2 border-ink bg-muted px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wide text-sub">
          Magic link is simulated
        </span>
      </div>
    </div>
  );
}
