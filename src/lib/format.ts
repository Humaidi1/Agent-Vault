/** Deterministic "now" for the seeded December 2026 narrative. */
export const DEMO_NOW = "2026-12-26T17:00:00.000Z";

const DATE_FMT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const SHORT_DATE_FMT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const DATETIME_FMT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

export function formatUsd(value: number, fractionDigits = 0): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatUsdPrecise(value: number, fractionDigits = 2): string {
  return formatUsd(value, fractionDigits);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function formatTokens(value: number): string {
  return `${new Intl.NumberFormat("en-US").format(value)} tokens`;
}

export function formatPercent(value: number, fractionDigits = 1): string {
  return `${value.toFixed(fractionDigits)}%`;
}

export function formatSignedPercent(value: number, fractionDigits = 1): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(fractionDigits)}%`;
}

export function formatDate(iso: string): string {
  return DATE_FMT.format(new Date(iso));
}

export function formatShortDate(iso: string): string {
  return SHORT_DATE_FMT.format(new Date(iso));
}

/** Deterministic UTC timestamp, e.g. "Dec 18, 2026 · 14:32 UTC". */
export function formatDateTime(iso: string): string {
  return `${DATETIME_FMT.format(new Date(iso))} UTC`;
}

/** Formats a YYYY-MM key as "Jul" or "Jul 2026". */
export function formatMonthKey(monthKey: string, includeYear = false): string {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, 1));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    ...(includeYear ? { year: "numeric" as const } : {}),
    timeZone: "UTC",
  }).format(date);
}

/** Whole days between an ISO timestamp and the fixed demo clock. */
export function daysSince(iso: string): number {
  const diff = new Date(DEMO_NOW).getTime() - new Date(iso).getTime();
  return Math.max(0, Math.floor(diff / 86_400_000));
}

export function daysUntil(iso: string): number {
  const diff = new Date(iso).getTime() - new Date(DEMO_NOW).getTime();
  return Math.ceil(diff / 86_400_000);
}

export function initialsOf(name: string): string {
  const parts = name
    .replace(/^Dr\.\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

/** Turns snake_case enum values into readable labels. */
export function humanize(value: string): string {
  const spaced = value.replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Percentage change between two numeric values, guarding divide-by-zero. */
export function percentChange(current: number, previous: number): number {
  if (previous === 0) return 0;
  return ((current - previous) / previous) * 100;
}
