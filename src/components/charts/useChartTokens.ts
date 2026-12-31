"use client";

import { useEffect, useState } from "react";

export interface ChartTokens {
  ink: string;
  surface: string;
  muted: string;
  accent: string;
  cyan: string;
  coral: string;
  emerald: string;
  amber: string;
  soft: string;
  sub: string;
  fg: string;
  accentInk: string;
  mono: string;
  display: string;
}

const VAR_MAP: Record<keyof ChartTokens, string> = {
  ink: "--av-ink",
  surface: "--av-surface",
  muted: "--av-muted",
  accent: "--av-accent",
  cyan: "--av-cyan",
  coral: "--av-coral",
  emerald: "--av-emerald",
  amber: "--av-amber",
  soft: "--av-soft",
  sub: "--av-text",
  fg: "--av-ink",
  accentInk: "--av-accent-ink",
  mono: "--av-font-mono",
  display: "--av-font-display",
};

const FALLBACK = Object.fromEntries(
  Object.entries(VAR_MAP).map(([key, cssVar]) => [key, `var(${cssVar})`]),
) as unknown as ChartTokens;

function resolveVar(styles: CSSStyleDeclaration, name: string): string {
  let value = styles.getPropertyValue(name).trim();
  let guard = 0;
  while (value.startsWith("var(") && guard < 4) {
    const inner = value.slice(4, -1).trim();
    value = styles.getPropertyValue(inner).trim();
    guard += 1;
  }
  return value || `var(${name})`;
}

function readTokens(): ChartTokens {
  if (typeof window === "undefined" || typeof document === "undefined") return FALLBACK;
  const styles = window.getComputedStyle(document.documentElement);
  const entries = Object.entries(VAR_MAP).map(([key, cssVar]) => [key, resolveVar(styles, cssVar)]);
  return Object.fromEntries(entries) as unknown as ChartTokens;
}

/**
 * Resolves CSS custom properties to concrete color strings for Recharts SVG
 * attributes. Re-reads whenever <html data-theme> or <html data-accent>
 * changes. No color literals live in chart code.
 */
export function useChartTokens(): ChartTokens {
  const [tokens, setTokens] = useState<ChartTokens>(FALLBACK);

  useEffect(() => {
    const update = () => setTokens(readTokens());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-accent", "class", "style"],
    });
    return () => observer.disconnect();
  }, []);

  return tokens;
}

export const MODEL_FILL_KEYS = ["accent", "cyan", "emerald", "amber", "coral", "soft"] as const;
