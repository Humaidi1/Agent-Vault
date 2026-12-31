"use client";

import { useId } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { copyText } from "@/lib/clipboard";
import { useToast } from "@/providers/ToastProvider";

export interface CodeCopyBoxProps {
  title: string;
  code: string;
  copyLabel?: string;
  copyDescription?: string;
  className?: string;
  codeClassName?: string;
}

/**
 * Bordered code block with an integrated clipboard action. Clipboard failures
 * fall back to a selectable block plus an error toast; raw code is rendered as
 * text by React (never injected as HTML).
 */
export function CodeCopyBox({
  title,
  code,
  copyLabel = "Copy JSON",
  copyDescription,
  className,
  codeClassName,
}: CodeCopyBoxProps) {
  const headingId = useId();
  const { toast } = useToast();

  const handleCopy = async () => {
    const ok = await copyText(code);
    if (ok) {
      toast({
        title: `${title} copied`,
        description: copyDescription ?? "The code block is on your clipboard.",
        tone: "success",
      });
    } else {
      toast({
        title: "Clipboard unavailable",
        description: "Select the code block and copy it manually.",
        tone: "error",
      });
    }
  };

  return (
    <section
      aria-labelledby={headingId}
      className={cn("flex flex-col border-2 border-ink bg-muted", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-surface px-3 py-2">
        <h3 id={headingId} className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-soft">
          {title}
        </h3>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleCopy}
          aria-label={`Copy ${title}`}
          leftIcon={<Copy size={14} strokeWidth={2.5} aria-hidden="true" />}
        >
          {copyLabel}
        </Button>
      </div>
      <pre
        tabIndex={0}
        aria-label={`${title} code`}
        className={cn(
          "overflow-auto whitespace-pre-wrap break-words bg-muted p-3.5 font-mono text-[11px] leading-relaxed text-fg",
          codeClassName,
        )}
      >
        <code>{code}</code>
      </pre>
    </section>
  );
}
