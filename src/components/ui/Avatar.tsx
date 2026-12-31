import { cn } from "@/lib/cn";
import { initialsOf } from "@/lib/format";

export type AvatarTone = "lime" | "cyan" | "amber" | "emerald" | "coral" | "inverse" | "muted";

const TONE_CLASS: Record<AvatarTone, string> = {
  lime: "bg-accent text-accent-ink",
  cyan: "bg-cyan text-accent-ink",
  amber: "bg-amber text-accent-ink",
  emerald: "bg-emerald text-accent-ink",
  coral: "bg-coral text-accent-ink",
  inverse: "bg-inverse text-bg",
  muted: "bg-muted text-fg",
};

const SIZE_CLASS = {
  sm: "size-8 text-[10px]",
  md: "size-10 text-xs",
  lg: "size-12 text-sm",
} as const;

export function Avatar({
  name,
  tone = "muted",
  size = "md",
  className,
  decorative = true,
}: {
  name: string;
  tone?: AvatarTone;
  size?: keyof typeof SIZE_CLASS;
  className?: string;
  decorative?: boolean;
}) {
  return (
    <span
      aria-hidden={decorative ? "true" : undefined}
      aria-label={decorative ? undefined : name}
      role={decorative ? undefined : "img"}
      title={decorative ? undefined : name}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center border-2 border-ink font-mono font-bold leading-none shadow-brutal-sm",
        TONE_CLASS[tone],
        SIZE_CLASS[size],
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}
