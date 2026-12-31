"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAppState } from "@/providers/AppStateProvider";
import { MagicLinkCard } from "./MagicLinkCard";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface LoginErrors {
  email?: string;
  password?: string;
}

export function LoginScreen() {
  const router = useRouter();
  const { toast } = useAppState();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [pending, setPending] = useState<"form" | "magic" | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const validateEmail = (value: string): string | undefined => {
    const trimmed = value.trim();
    if (!trimmed) return "Work email is required.";
    if (!EMAIL_PATTERN.test(trimmed)) return "Enter a valid work email like maya@northbeam.studio.";
    return undefined;
  };

  const submitSignIn = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const nextErrors: LoginErrors = {
      email: validateEmail(email),
      password: password.length < 8 ? "Password must be at least 8 characters." : undefined,
    };
    setErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) return;

    setPending("form");
    window.setTimeout(() => {
      toast({
        title: "Signed in to the Northbeam AI Studio demo",
        description: "Demo only — no real authentication occurred and nothing left this browser.",
        tone: "success",
      });
      router.push("/");
    }, 800);
  };

  const requestMagicLink = () => {
    if (pending) return;
    const emailError = validateEmail(email);
    if (emailError) {
      setErrors({ email: emailError });
      return;
    }
    setErrors({});
    const target = email.trim();
    setPending("magic");
    window.setTimeout(() => {
      setPending(null);
      setSentTo(target);
    }, 650);
  };

  return (
    <div className="flex flex-col gap-5">
      <Card shadow="md" className="p-5 sm:p-7">
        {sentTo ? (
          <MagicLinkCard email={sentTo} onUseDifferentEmail={() => setSentTo(null)} />
        ) : (
          <div className="flex flex-col gap-5">
            <div>
              <p className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-soft">
                <span aria-hidden="true" className="inline-block size-2.5 border border-ink bg-accent" />
                Demo sign in
              </p>
              <h1 className="mt-2 font-display text-3xl font-black uppercase leading-[0.95] tracking-tight text-fg sm:text-4xl">
                Welcome back
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-sub">
                Step into the Northbeam AI Studio demo workspace. Any valid email and an 8+ character password gets
                you inside — no account is created.
              </p>
            </div>

            <form className="flex flex-col gap-4" noValidate onSubmit={submitSignIn}>
              <Input
                id="login-email"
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
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                label="Password"
                autoComplete="current-password"
                required
                value={password}
                error={errors.password}
                placeholder="At least 8 characters"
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
                    aria-controls="login-password"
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
                loading={pending === "form"}
                loadingLabel="Signing in…"
                disabled={pending !== null}
                leftIcon={<KeyRound size={17} strokeWidth={2.5} aria-hidden="true" />}
              >
                Sign in to demo
              </Button>

              <div className="flex items-center gap-3" aria-hidden="true">
                <span className="h-0.5 flex-1 bg-ink-subtle" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-soft">or</span>
                <span className="h-0.5 flex-1 bg-ink-subtle" />
              </div>

              <Button
                type="button"
                variant="secondary"
                size="md"
                fullWidth
                loading={pending === "magic"}
                loadingLabel="Preparing link…"
                disabled={pending !== null}
                onClick={requestMagicLink}
                leftIcon={<Mail size={16} strokeWidth={2.5} aria-hidden="true" />}
              >
                Email me a magic link
              </Button>
            </form>

            <p className="inline-flex items-start gap-2 border-2 border-ink bg-muted px-3 py-2.5 text-xs leading-relaxed text-sub">
              <ShieldCheck size={15} strokeWidth={2.5} aria-hidden="true" className="mt-0.5 shrink-0 text-fg" />
              <span>Demo mode: no email is sent and no credentials leave this browser.</span>
            </p>
          </div>
        )}
      </Card>

      <p className="text-center text-sm text-sub">
        New to AgentVault?{" "}
        <Link
          href="/signup"
          className="font-bold text-fg underline decoration-2 underline-offset-4 hover:bg-accent hover:text-accent-ink"
        >
          Create a workspace
        </Link>
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 border-2 border-ink bg-surface px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wide text-fg">
          <Sparkles size={12} strokeWidth={2.5} aria-hidden="true" />
          Maya Okafor · Owner
        </span>
        <span className="inline-flex items-center border-2 border-ink bg-muted px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wide text-sub">
          Any valid email works
        </span>
      </div>
    </div>
  );
}
