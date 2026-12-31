"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, type YAxisTickContentProps } from "recharts";
import type { ModelBreakdownRow } from "@/data/selectors";
import { formatNumber, formatPercent, formatUsd } from "@/lib/format";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { MODEL_FILL_KEYS, useChartTokens } from "@/components/charts/useChartTokens";

export function ModelCostChart({ rows, height = 280 }: { rows: ModelBreakdownRow[]; height?: number }) {
  const tokens = useChartTokens();
  const swatchClasses = ["bg-accent", "bg-cyan", "bg-emerald", "bg-amber", "bg-coral", "bg-soft"];
  const legend = rows.map((row, index) => ({
    label: row.model,
    swatchClassName: swatchClasses[index % swatchClasses.length] ?? "bg-accent",
  }));
  const tooltipStyle = {
    backgroundColor: tokens.surface,
    border: `2px solid ${tokens.ink}`,
    borderRadius: 0,
    boxShadow: `4px 4px 0 ${tokens.ink}`,
    color: tokens.fg,
    fontFamily: tokens.mono,
    fontSize: 12,
  };
  const renderModelTick = ({ x, y, payload }: YAxisTickContentProps) => (
    <text
      x={Number(x)}
      y={Number(y)}
      dy={3.5}
      textAnchor="end"
      fill={tokens.fg}
      fontFamily={tokens.mono}
      fontSize={10}
    >
      {String(payload.value)}
    </text>
  );
  const top = rows[0];
  const summary = top
    ? `Horizontal bar chart of token spend by model. ${top.model} is the largest cost at ${formatUsd(top.costUsd, 2)} (${formatPercent(top.sharePct)} of spend).`
    : "No model spend recorded for this selection.";

  return (
    <ChartFrame
      summary={summary}
      headers={["Model", "Token spend (USD)", "Share (%)", "Runs", "Tokens"]}
      rows={rows.map((row) => [
        row.model,
        formatUsd(row.costUsd, 2),
        row.sharePct.toFixed(1),
        row.runs,
        formatNumber(row.tokens),
      ])}
      legend={legend}
    >
      <div className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={tokens.ink} strokeOpacity={0.16} horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: tokens.soft, fontSize: 11, fontFamily: tokens.mono }}
              tickLine={false}
              axisLine={{ stroke: tokens.ink, strokeWidth: 2 }}
              tickFormatter={(value: number) => `$${Math.round(value)}`}
            />
            <YAxis
              type="category"
              dataKey="model"
              width={118}
              tick={renderModelTick}
              tickLine={false}
              axisLine={{ stroke: tokens.ink, strokeWidth: 2 }}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              labelStyle={{ color: tokens.fg, fontWeight: 700 }}
              itemStyle={{ color: tokens.sub }}
              cursor={{ fill: tokens.muted, fillOpacity: 0.7 }}
              formatter={(value, name) => [
                name === "costUsd" ? formatUsd(Number(value ?? 0), 2) : String(value ?? ""),
                "Token spend",
              ]}
            />
            <Bar dataKey="costUsd" name="Token spend" stroke={tokens.ink} strokeWidth={2} barSize={20} isAnimationActive={false}>
              {rows.map((row, index) => (
                <Cell
                  key={row.model}
                  fill={tokens[MODEL_FILL_KEYS[index % MODEL_FILL_KEYS.length] ?? "accent"]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}
