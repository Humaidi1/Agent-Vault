import type { AuditReport, Finding } from "../types.js";

type Palette = {
  bold: (text: string) => string;
  dim: (text: string) => string;
  red: (text: string) => string;
  yellow: (text: string) => string;
  green: (text: string) => string;
  cyan: (text: string) => string;
  inverse: (text: string) => string;
};

function style(enabled: boolean, code: string, text: string): string {
  return enabled ? `\x1b[${code}m${text}\x1b[0m` : text;
}

function createPalette(enabled: boolean): Palette {
  return {
    bold: (text) => style(enabled, "1", text),
    dim: (text) => style(enabled, "2", text),
    red: (text) => style(enabled, "31", text),
    yellow: (text) => style(enabled, "33", text),
    green: (text) => style(enabled, "32", text),
    cyan: (text) => style(enabled, "36", text),
    inverse: (text) => style(enabled, "7", text),
  };
}

function formatFinding(finding: Finding, palette: Palette): string[] {
  const severity =
    finding.severity === "critical"
      ? palette.red(palette.bold("CRITICAL"))
      : palette.yellow(palette.bold("WARNING"));
  const location = `${finding.file}:${finding.line}:${finding.column}`;
  const lines = [
    `  ${palette.cyan(finding.code)} ${severity} ${palette.bold(location)}`,
    `    ${finding.message}`,
  ];
  if (finding.snippet !== "") {
    lines.push(`    ${palette.dim(`> ${finding.snippet}`)}`);
  }
  return lines;
}

/**
 * Human-readable terminal summary. Colors are only emitted when the caller
 * enables them (TTY and no NO_COLOR), keeping CI logs plain and searchable.
 */
export function formatTerminalReport(report: AuditReport, colorEnabled: boolean): string {
  const palette = createPalette(colorEnabled);
  const lines: string[] = [];

  lines.push(palette.inverse(palette.bold(` AGENTVAULT AUDIT CLI · v${report.meta.version} `)));
  lines.push(palette.dim("Neo-Brutalist static checks: tokens, accessibility, secrets and stubs."));
  lines.push(`Root: ${report.meta.root}`);
  lines.push(`Scanned ${report.meta.filesScanned} files in ${report.meta.durationMs} ms · Node ${report.meta.node}`);
  lines.push("");

  lines.push(palette.bold("RULE BREAKDOWN"));
  for (const rule of report.rules) {
    const status = rule.passed ? palette.green("PASS") : rule.critical > 0 ? palette.red("FAIL") : palette.yellow("WARN");
    const counts = rule.passed
      ? palette.dim("0 findings")
      : `${rule.critical} critical · ${rule.warning} warnings`;
    lines.push(`  ${status} ${palette.cyan(rule.code)} ${rule.title} ${palette.dim("—")} ${counts}`);
  }
  lines.push("");

  lines.push(palette.bold("FINDINGS"));
  if (report.findings.length === 0) {
    lines.push(`  ${palette.green("No findings — every rule passed.")}`);
  } else {
    for (const finding of report.findings) {
      lines.push(...formatFinding(finding, palette));
    }
  }
  lines.push("");

  const { summary } = report;
  const criticalLabel = summary.critical > 0 ? palette.red(palette.bold(String(summary.critical))) : palette.green("0");
  const warningLabel = summary.warning > 0 ? palette.yellow(palette.bold(String(summary.warning))) : palette.green("0");
  lines.push(
    `${palette.bold("Summary")}: ${criticalLabel} critical · ${warningLabel} warnings · ${summary.rulesPassed}/${summary.rulesTotal} rules passed · score ${summary.score}/100`,
  );

  if (summary.critical > 0) {
    lines.push(palette.red(palette.bold(`RESULT: FAIL — ${summary.critical} critical finding(s) must be fixed before shipping.`)));
  } else if (summary.warning > 0) {
    lines.push(
      palette.yellow(
        palette.bold(`RESULT: PASS with warnings — no critical findings; ${summary.warning} warning(s) need follow-up.`),
      ),
    );
  } else {
    lines.push(palette.green(palette.bold("RESULT: PASS — zero findings.")));
  }

  return `${lines.join("\n")}\n`;
}
