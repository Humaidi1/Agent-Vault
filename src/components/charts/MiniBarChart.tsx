"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { formatNumber } from "@/lib/format";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { useChartTokens } from "@/components/charts/useChartTokens";

export interface MiniBarPoint {
  label: string;
  value: number;
}

export function MiniBarChart({
  data,
  height = 200,
  label = "Runs per month",
}: {
  data: MiniBarPoint[];
  height?: number;
  label?: string;
}) {
  const tokens = useChartTokens();
  const summary = `${label}: ${data.map((point) => `${point.label} ${formatNumber(point.value)}`).join(", ")}.`;

  return (
    <ChartFrame
      summary={summary}
      headers={["Period", label]}
      rows={data.map((point) => [point.label, formatNumber(point.value)])}
    >
      <div className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
            <CartesianGrid stroke={tokens.ink} strokeOpacity={0.16} vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: tokens.soft, fontSize: 10, fontFamily: tokens.mono }}
              tickLine={false}
              axisLine={{ stroke: tokens.ink, strokeWidth: 2 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: tokens.surface,
                border: `2px solid ${tokens.ink}`,
                borderRadius: 0,
                boxShadow: `4px 4px 0 ${tokens.ink}`,
                color: tokens.fg,
                fontFamily: tokens.mono,
                fontSize: 12,
              }}
              labelStyle={{ color: tokens.fg, fontWeight: 700 }}
              itemStyle={{ color: tokens.sub }}
              cursor={{ fill: tokens.muted, fillOpacity: 0.7 }}
              formatter={(value) => [formatNumber(Number(value ?? 0)), label]}
            />
            <Bar dataKey="value" fill={tokens.accent} stroke={tokens.ink} strokeWidth={2} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}
