import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export interface FieldShellProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  optional?: boolean;
  className?: string;
  children: ReactNode;
  labelAside?: ReactNode;
}

export function describedBy(...ids: Array<string | undefined | false>): string | undefined {
  const list = ids.filter((value): value is string => Boolean(value));
  return list.length > 0 ? list.join(" ") : undefined;
}

/** Visible label, optional hint and high-contrast inline error for any control. */
export function FieldShell({
  id,
  label,
  error,
  hint,
  required,
  optional,
  className,
  children,
  labelAside,
}: FieldShellProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-fg"
        >
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
          {required ? <span className="sr-only"> (required)</span> : null}
          {optional ? <span className="ml-1 font-normal normal-case tracking-normal text-soft">(optional)</span> : null}
        </label>
        {labelAside}
      </div>
      {children}
      {hint && !error ? (
        <p id={hintId} className="text-xs leading-relaxed text-soft">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="inline-flex w-fit items-start gap-1.5 border-2 border-ink bg-coral px-2 py-1 font-mono text-xs font-bold leading-snug text-accent-ink"
        >
          <AlertCircle size={14} strokeWidth={2.5} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

export const controlClass =
  "w-full border-2 border-ink bg-surface px-3 text-sm text-fg placeholder:text-soft aria-[invalid=true]:border-coral disabled:cursor-not-allowed disabled:border-disabled disabled:bg-muted disabled:text-disabled";

export const inputClass = cn(controlClass, "h-11");
export const textareaClass = cn(controlClass, "min-h-24 py-2.5 leading-relaxed");
export const selectClass = cn(controlClass, "h-11 appearance-none pr-9");
