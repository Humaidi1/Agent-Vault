import type { AuditReport } from "../types.js";

/** Serialize the JSON report with a trailing newline for stable diffs. */
export function renderJsonReport(report: AuditReport): string {
  return `${JSON.stringify(report, null, 2)}\n`;
}
