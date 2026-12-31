import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export type ToastTone = "success" | "error" | "warning" | "info";

export interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

export interface ToastProps {
  item: ToastItem;
  onDismiss: (id: string) => void;
}

const TONE_TILE: Record<ToastTone, string> = {
  success: "bg-emerald",
  error: "bg-coral",
  warning: "bg-amber",
  info: "bg-cyan",
};

function ToneIcon({ tone }: { tone: ToastTone }) {
  const shared = { size: 18, strokeWidth: 2.5, "aria-hidden": true } as const;
  if (tone === "success") return <CheckCircle2 {...shared} />;
  if (tone === "error") return <XCircle {...shared} />;
  if (tone === "warning") return <AlertTriangle {...shared} />;
  return <Info {...shared} />;
}

/** Presentational toast card rendered inside the provider's live region. */
export function Toast({ item, onDismiss }: ToastProps) {
  return (
    <div
      role="status"
      className="pointer-events-auto flex items-start gap-3 border-[3px] border-ink bg-surface p-3 text-fg shadow-brutal-md"
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center border-2 border-ink text-accent-ink",
          TONE_TILE[item.tone],
        )}
      >
        <ToneIcon tone={item.tone} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold leading-snug text-fg">{item.title}</p>
        {item.description ? <p className="mt-1 text-xs leading-relaxed text-sub">{item.description}</p> : null}
      </div>
      <button
        type="button"
        aria-label={`Dismiss notification: ${item.title}`}
        onClick={() => onDismiss(item.id)}
        className="flex size-9 shrink-0 items-center justify-center border-2 border-ink bg-surface text-fg shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
      >
        <X size={15} strokeWidth={3} aria-hidden="true" />
      </button>
    </div>
  );
}
