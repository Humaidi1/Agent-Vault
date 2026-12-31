import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type"> {
  id: string;
  label: ReactNode;
  description?: ReactNode;
  error?: string;
  containerClassName?: string;
}

/**
 * Labelled square checkbox with optional description and inline error.
 * Native input semantics keep keyboard and screen-reader behavior intact.
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { id, label, description, error, containerClassName, className, disabled, ...rest },
  ref,
) {
  const descId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [descId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      <label
        htmlFor={id}
        className={cn(
          "flex cursor-pointer items-start gap-3 border-2 border-ink p-2.5",
          disabled ? "cursor-not-allowed bg-muted" : "bg-surface hover:bg-muted",
        )}
      >
        <input
          ref={ref}
          id={id}
          type="checkbox"
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "mt-0.5 size-5 shrink-0 cursor-pointer accent-accent disabled:cursor-not-allowed",
            className,
          )}
          {...rest}
        />
        <span className="min-w-0">
          <span className={cn("block text-xs font-bold", disabled ? "text-disabled" : "text-fg")}>{label}</span>
          {description ? (
            <span
              id={descId}
              className={cn("mt-0.5 block text-xs leading-relaxed", disabled ? "text-disabled" : "text-sub")}
            >
              {description}
            </span>
          ) : null}
        </span>
      </label>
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
});
