import type { ReactNode } from "react";

export interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ eyebrow, title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-soft">
          <span aria-hidden="true" className="inline-block h-3 w-1.5 border border-ink bg-accent" />
          {eyebrow}
        </p>
        <h1 className="mt-2 font-display text-3xl font-black uppercase leading-[0.95] tracking-tight text-fg sm:text-4xl xl:text-5xl">
          {title}
        </h1>
        <div className="mt-3 max-w-3xl text-sm leading-relaxed text-sub sm:text-base">{description}</div>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2 md:justify-end">{actions}</div> : null}
    </header>
  );
}
