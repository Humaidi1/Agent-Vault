"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MonthlyUsagePoint } from "@/data/selectors";
import { formatNumber, formatUsd } from "@/lib/format";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { useChartTokens } from "@/components/charts/useChartTokens";

const LEGEND = [
  { label: "Token spend", swatchClassName: "bg-accent" },
  { label: "Billed revenue", swatchClassName: "bg-cyan" },
];

export function SpendRevenueChart({ data, height = 300 }: { data: MonthlyUsagePoint[]; height?: number }) {
  const tokens = useChartTokens();
  const tooltipStyle = {
    backgroundColor: tokens.surface,
    border: `2px solid ${tokens.ink}`,
    borderRadius: 0,
    boxShadow: `4px 4px 0 ${tokens.ink}`,
    color: tokens.fg,
    fontFamily: tokens.mono,
    fontSize: 12,
  };
  const latest = data[data.length - 1];
  const summary = `Grouped bar chart comparing monthly token spend with billed revenue from July to December 2026. In December, billed revenue was ${formatUsd(latest?.billedUsd ?? 0)} and token spend was ${formatUsd(latest?.tokenSpendUsd ?? 0, 2)}.`;

  return (
    <ChartFrame
      summary={summary}
      headers={["Month", "Token spend (USD)", "Billed revenue (USD)", "Gross margin (%)"]}
      rows={data.map((point) => [
        `${point.label} 2026`,
        formatUsd(point.tokenSpendUsd, 2),
        formatUsd(point.billedUsd),
        point.grossMarginPct.toFixed(1),
      ])}
      legend={LEGEND}
    >
      <div className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: -12, bottom: 0 }} barGap={4}>
            <CartesianGrid stroke={tokens.ink} strokeOpacity={0.16} vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: tokens.soft, fontSize: 11, fontFamily: tokens.mono }}
              tickLine={false}
              axisLine={{ stroke: tokens.ink, strokeWidth: 2 }}
              tickMargin={8}
            />
            <YAxis
              tick={{ fill: tokens.soft, fontSize: 11, fontFamily: tokens.mono }}
              tickLine={false}
              axisLine={{ stroke: tokens.ink, strokeWidth: 2 }}
              tickFormatter={(value: number) => `$${Math.round(value / 1000)}k`}
              width={48}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              labelStyle={{ color: tokens.fg, fontWeight: 700 }}
              itemStyle={{ color: tokens.sub }}
              cursor={{ fill: tokens.muted, fillOpacity: 0.7 }}
              labelFormatter={(label) => `${String(label)} 2026`}
              formatter={(value, name) => [
                formatUsd(Number(value ?? 0), name === "tokenSpendUsd" ? 2 : 0),
                name === "tokenSpendUsd" ? "Token spend" : "Billed revenue",
              ]}
            />
            <Bar dataKey="billedUsd" name="Billed revenue" fill={tokens.cyan} stroke={tokens.ink} strokeWidth={2} isAnimationActive={false} />
            <Bar dataKey="tokenSpendUsd" name="Token spend" fill={tokens.accent} stroke={tokens.ink} strokeWidth={2} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="sr-only">
        {formatNumber(latest?.tokens ?? 0)} tokens processed in December across {latest?.runs ?? 0} runs.
      </p>
    </ChartFrame>
  );
}
