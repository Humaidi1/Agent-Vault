import { cn } from "@/lib/cn";

export interface SkeletonProps {
  className?: string;
}

/**
 * Loading placeholder block. Decorative by default (hidden from assistive tech),
 * so pair it with a real status message when content is pending.
 */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse border-2 border-ink bg-muted motion-reduce:animate-none", className)}
    />
  );
}
