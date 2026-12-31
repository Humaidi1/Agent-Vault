"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, YAxis } from "recharts";
import { formatUsd } from "@/lib/format";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { useChartTokens } from "@/components/charts/useChartTokens";

export interface SparkPoint {
  label: string;
  value: number;
}

export function MiniSparkline({
  data,
  height = 96,
  label = "Monthly billed revenue",
  valueFormatter = (value: number) => formatUsd(value),
}: {
  data: SparkPoint[];
  height?: number;
  label?: string;
  valueFormatter?: (value: number) => string;
}) {
  const tokens = useChartTokens();
  const first = data[0]?.value ?? 0;
  const last = data[data.length - 1]?.value ?? 0;
  const summary = `${label} sparkline from ${data[0]?.label ?? "start"} (${valueFormatter(first)}) to ${data[data.length - 1]?.label ?? "end"} (${valueFormatter(last)}).`;

  return (
    <ChartFrame
      summary={summary}
      headers={[label, "Value"]}
      rows={data.map((point) => [point.label, valueFormatter(point.value)])}
    >
      <div className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 6, left: 6, bottom: 4 }}>
            <YAxis hide domain={["dataMin - 1000", "dataMax + 1000"]} />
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
              formatter={(value) => [valueFormatter(Number(value ?? 0)), label]}
            />
            <Line
              type="linear"
              dataKey="value"
              stroke={tokens.accent}
              strokeWidth={3}
              dot={{ r: 3, fill: tokens.accent, stroke: tokens.ink, strokeWidth: 2 }}
              activeDot={{ r: 5, fill: tokens.accent, stroke: tokens.ink, strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}
