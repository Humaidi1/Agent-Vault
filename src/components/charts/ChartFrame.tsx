import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface ChartLegendItem {
  label: string;
  swatchClassName: string;
}

export function ChartLegend({ items, className }: { items: ChartLegendItem[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5", className)}>
      {items.map((item) => (
        <li key={item.label} className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wide text-sub">
          <span aria-hidden="true" className={cn("inline-block size-3 border-2 border-ink", item.swatchClassName)} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

export interface ChartFrameProps {
  title?: string;
  summary: string;
  headers: string[];
  rows: Array<Array<string | number>>;
  legend?: ChartLegendItem[];
  legendPosition?: "top" | "bottom";
  children: ReactNode;
  className?: string;
}

/**
 * Figure wrapper that keeps charts accessible: the SVG is hidden from assistive
 * tech and a text summary plus a visually hidden data table is provided.
 */
export function ChartFrame({
  title,
  summary,
  headers,
  rows,
  legend,
  legendPosition = "bottom",
  children,
  className,
}: ChartFrameProps) {
  return (
    <figure className={cn("min-w-0", className)}>
      {legend && legendPosition === "top" ? <ChartLegend items={legend} className="mb-3" /> : null}
      <figcaption className="sr-only">{summary}</figcaption>
      {title ? <p className="sr-only">{title}</p> : null}
      <div aria-hidden="true" role="presentation">
        {children}
      </div>
      {legend && legendPosition === "bottom" ? <ChartLegend items={legend} className="mt-3" /> : null}
      <div className="sr-only">
        <table>
          <caption>{title ?? summary}</caption>
          <thead>
            <tr>
              {headers.map((header) => (
                <th key={header} scope="col">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
