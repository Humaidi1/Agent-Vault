import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { buttonClass } from "@/lib/button-styles";

export default function NotFound() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-2xl border-[3px] border-ink bg-surface p-6 text-fg shadow-brutal-lg sm:p-10">
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center border-2 border-ink bg-accent text-accent-ink shadow-brutal-sm">
            <Compass size={22} strokeWidth={2.5} aria-hidden="true" />
          </span>
          <p className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-soft">Error 404 · Route not found</p>
        </div>
        <p className="mt-6 font-display text-7xl font-black leading-none tracking-tight text-fg sm:text-8xl">404</p>
        <h1 className="mt-4 font-display text-2xl font-black uppercase leading-tight tracking-tight text-fg sm:text-3xl">
          This page is not in the vault.
        </h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-sub sm:text-base">
          The address you opened does not match a workspace route. Head back to the Overview dashboard or use the
          sidebar to pick a destination. No data was changed.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href="/" className={buttonClass({ variant: "primary", size: "md" })}>
            <ArrowLeft size={16} strokeWidth={2.5} aria-hidden="true" />
            Back to Overview
          </Link>
          <Link href="/design-system" className={buttonClass({ variant: "secondary", size: "md" })}>
            Open Design System
          </Link>
        </div>
      </div>
    </main>
  );
}
