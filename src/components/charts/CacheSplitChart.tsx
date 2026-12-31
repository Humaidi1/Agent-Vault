import type { CacheStats } from "@/data/selectors";
import { formatNumber, formatPercent, formatTokens } from "@/lib/format";
import { ChartFrame } from "@/components/charts/ChartFrame";

const LEGEND = [
  { label: "Cached input", swatchClassName: "bg-cyan" },
  { label: "Uncached input", swatchClassName: "bg-accent" },
  { label: "Output", swatchClassName: "bg-amber" },
];

export function CacheSplitChart({ stats, height = 280 }: { stats: CacheStats; height?: number }) {
  const input = Math.max(0, stats.inputTokens);
  const cachedPct = input > 0 ? (stats.cachedInputTokens / input) * 100 : 0;
  const uncachedPct = Math.max(0, 100 - cachedPct);
  const outputSharePct = stats.totalTokens > 0 ? (stats.outputTokens / stats.totalTokens) * 100 : 0;
  const summary = `Cache hit ratio is ${formatPercent(stats.hitRatioPct)}. Of ${formatNumber(input)} input tokens, ${formatNumber(stats.cachedInputTokens)} were served from cache and ${formatNumber(stats.uncachedInputTokens)} were uncached. Output tokens totaled ${formatNumber(stats.outputTokens)}.`;

  return (
    <ChartFrame
      summary={summary}
      headers={["Segment", "Tokens", "Share of input (%)"]}
      rows={[
        ["Cached input", formatNumber(stats.cachedInputTokens), cachedPct.toFixed(1)],
        ["Uncached input", formatNumber(stats.uncachedInputTokens), uncachedPct.toFixed(1)],
        ["Output", formatNumber(stats.outputTokens), "n/a"],
      ]}
      legend={LEGEND}
    >
      <div className="flex h-full flex-col justify-between gap-5 border-2 border-ink bg-muted p-4" style={{ minHeight: height }}>
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Cache hit ratio</p>
          <p className="mt-1 font-display text-5xl font-black leading-none tracking-tight text-fg">
            {formatPercent(stats.hitRatioPct)}
          </p>
          <p className="mt-2 text-sm text-sub">
            cached input ÷ total input · {formatTokens(stats.inputTokens)} input
          </p>
        </div>

        <div>
          <div className="flex h-10 w-full border-2 border-ink bg-surface">
            {stats.cachedInputTokens > 0 ? (
              <div className="h-full border-r-2 border-ink bg-cyan" style={{ width: `${cachedPct}%` }} />
            ) : null}
            {stats.uncachedInputTokens > 0 ? (
              <div className="h-full bg-accent" style={{ width: `${uncachedPct}%` }} />
            ) : null}
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-3">
          <div className="border-2 border-ink bg-surface p-3">
            <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Cached</dt>
            <dd className="mt-1 font-mono text-sm font-bold text-fg">{formatNumber(stats.cachedInputTokens)}</dd>
            <dd className="mt-0.5 font-mono text-[11px] text-soft">{formatPercent(cachedPct)} of input</dd>
          </div>
          <div className="border-2 border-ink bg-surface p-3">
            <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Uncached</dt>
            <dd className="mt-1 font-mono text-sm font-bold text-fg">{formatNumber(stats.uncachedInputTokens)}</dd>
            <dd className="mt-0.5 font-mono text-[11px] text-soft">{formatPercent(uncachedPct)} of input</dd>
          </div>
          <div className="border-2 border-ink bg-surface p-3">
            <dt className="font-mono text-[10px] font-bold uppercase tracking-wide text-soft">Output</dt>
            <dd className="mt-1 font-mono text-sm font-bold text-fg">{formatNumber(stats.outputTokens)}</dd>
            <dd className="mt-0.5 font-mono text-[11px] text-soft">{formatPercent(outputSharePct)} of total</dd>
          </div>
        </dl>
      </div>
    </ChartFrame>
  );
}
