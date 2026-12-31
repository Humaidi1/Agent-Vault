import path from "node:path";
import { determinePathBase } from "../scanner.js";
import type { AuditReport } from "../types.js";

/** Escape a workflow-command message (https://docs.github.com/actions, workflow commands). */
function escapeData(value: string): string {
  return value.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
}

/** Property values additionally escape the separators `:` and `,`. */
function escapeProperty(value: string): string {
  return escapeData(value).replaceAll(":", "%3A").replaceAll(",", "%2C");
}

/** Annotation paths must be relative to the checkout, not to the scan target. */
function annotationPath(report: AuditReport, file: string, workspace: string): string {
  const absolute = path.join(determinePathBase(report.meta.root), file);
  const relative = path.relative(workspace, absolute);
  if (relative.startsWith("..") || path.isAbsolute(relative)) return file;
  return relative.split(path.sep).join("/");
}

/** Emit one workflow command per finding so GitHub pins it to the diff line. */
export function renderGithubReport(
  report: AuditReport,
  workspace: string = process.env.GITHUB_WORKSPACE ?? process.cwd(),
): string {
  const lines = report.findings.map((finding) => {
    const level = finding.severity === "critical" ? "error" : "warning";
    const file = escapeProperty(annotationPath(report, finding.file, workspace));
    const title = escapeProperty(`${finding.code} ${finding.rule}`);
    return `::${level} file=${file},line=${finding.line},col=${finding.column},title=${title}::${escapeData(finding.message)}`;
  });
  const { critical, warning, score } = report.summary;
  lines.push(`AgentVault audit: ${critical} critical, ${warning} warnings, score ${score}/100`);
  return `${lines.join("\n")}\n`;
}
