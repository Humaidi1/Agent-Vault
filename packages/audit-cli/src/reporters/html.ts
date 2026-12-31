import type { AuditReport, Finding, RuleSummary, Severity } from "../types.js";

/**
 * Self-contained Neo-Brutalist HTML report.
 *
 * ALLOWED EXCEPTION: this template owns its own hardcoded palette because the
 * report must render offline with no build step or external stylesheet. The
 * CLI package is excluded from AV001 scans, so these literals never leak into
 * app code. Every dynamic value is escaped through escapeHtml().
 */
export function escapeHtml(value: string | number): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function severityBadge(severity: Severity): string {
  return `<span class="badge badge-${severity}">${escapeHtml(severity.toUpperCase())}</span>`;
}

function verdictCopy(report: AuditReport): { label: string; tone: "pass" | "warn" | "fail"; detail: string } {
  const { summary } = report;
  if (summary.critical > 0) {
    return {
      label: "FAIL",
      tone: "fail",
      detail: `${summary.critical} critical finding${summary.critical === 1 ? "" : "s"} must be fixed before shipping.`,
    };
  }
  if (summary.warning > 0) {
    return {
      label: "PASS WITH WARNINGS",
      tone: "warn",
      detail: `No critical findings. ${summary.warning} warning${summary.warning === 1 ? "" : "s"} should be cleaned up next.`,
    };
  }
  return { label: "PASS", tone: "pass", detail: "Zero critical findings and zero warnings. Every rule passed." };
}

function renderRuleRow(rule: RuleSummary): string {
  const status = rule.passed
    ? `<span class="badge badge-pass">PASS</span>`
    : rule.critical > 0
      ? `<span class="badge badge-critical">FAIL</span>`
      : `<span class="badge badge-warning">WARN</span>`;
  const counts = rule.passed
    ? `<span class="dim">0 findings</span>`
    : `<strong>${rule.count}</strong> finding${rule.count === 1 ? "" : "s"} <span class="dim">(${rule.critical} critical · ${rule.warning} warnings)</span>`;
  return `
      <tr>
        <td class="mono"><strong>${escapeHtml(rule.code)}</strong></td>
        <td>
          <div class="rule-title">${escapeHtml(rule.title)} ${severityBadge(rule.severity)}</div>
          <p class="rule-desc">${escapeHtml(rule.description)}</p>
          <p class="rule-fix"><span class="mono">FIX</span> ${escapeHtml(rule.remediation)}</p>
        </td>
        <td class="nowrap">${status}<div class="count">${counts}</div></td>
      </tr>`;
}

function renderFindingRow(finding: Finding): string {
  return `
      <tr>
        <td class="nowrap">${severityBadge(finding.severity)}<div class="mono rule-code">${escapeHtml(finding.code)}</div></td>
        <td>
          <div class="rule-title">${escapeHtml(finding.rule)}</div>
          <div class="mono location">${escapeHtml(finding.file)}:${escapeHtml(finding.line)}:${escapeHtml(finding.column)}</div>
        </td>
        <td>
          <p class="finding-message">${escapeHtml(finding.message)}</p>
          <pre class="snippet"><code>${escapeHtml(finding.snippet)}</code></pre>
        </td>
      </tr>`;
}

function renderFindingsSection(report: AuditReport): string {
  if (report.findings.length === 0) {
    return `
    <section aria-labelledby="findings-heading">
      <h2 id="findings-heading">Findings</h2>
      <div class="celebration">
        <p class="celebration-kicker mono">ZERO FINDINGS</p>
        <p class="celebration-title">Clean sweep.</p>
        <p class="celebration-copy">Every audited file passed all ${escapeHtml(report.summary.rulesTotal)} rules — no hardcoded colors, unused tokens, deprecated utilities, missing labels, leaked secrets or dead links.</p>
      </div>
    </section>`;
  }
  const rows = report.findings.map(renderFindingRow).join("");
  return `
    <section aria-labelledby="findings-heading">
      <h2 id="findings-heading">Findings <span class="count-pill mono">${escapeHtml(report.summary.total)}</span></h2>
      <div class="table-wrap">
        <table class="findings-table">
          <thead>
            <tr>
              <th scope="col">Severity</th>
              <th scope="col">Rule &amp; location</th>
              <th scope="col">Message &amp; snippet</th>
            </tr>
          </thead>
          <tbody>${rows}
          </tbody>
        </table>
      </div>
    </section>`;
}

export function renderHtmlReport(report: AuditReport): string {
  const verdict = verdictCopy(report);
  const ruleRows = report.rules.map(renderRuleRow).join("");
  const criticalTone = report.summary.critical > 0 ? "danger" : "ok";
  const warningTone = report.summary.warning > 0 ? "warn" : "ok";
  const generated = escapeHtml(report.meta.generatedAt);
  const testCount = report.findings.length;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>AgentVault Audit Report · ${escapeHtml(report.summary.status.toUpperCase())}</title>
  <style>
    :root {
      --paper: #FFFDF5;
      --ink: #0B0B0F;
      --card: #FFFFFF;
      --muted: #F4F1E6;
      --lime: #D4F542;
      --coral: #FF5A5F;
      --amber: #FFB81C;
      --emerald: #22C55E;
      --cyan: #35D6F2;
      --text: #2B2B33;
      --soft: #57575F;
      --display: "Archivo Black", "Arial Black", "Segoe UI Black", "Helvetica Neue", Arial, sans-serif;
      --body: "Space Grotesk", "Segoe UI", "Helvetica Neue", Arial, sans-serif;
      --mono: "JetBrains Mono", "Cascadia Code", "SFMono-Regular", Consolas, "Liberation Mono", monospace;
    }
    * { box-sizing: border-box; border-radius: 0; }
    html { -webkit-text-size-adjust: 100%; }
    body {
      margin: 0;
      background-color: var(--paper);
      background-image:
        linear-gradient(to right, rgba(11, 11, 15, 0.08) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(11, 11, 15, 0.08) 1px, transparent 1px);
      background-size: 24px 24px;
      color: var(--text);
      font-family: var(--body);
      line-height: 1.55;
    }
    .page { max-width: 1180px; margin: 0 auto; padding: 28px 20px 56px; }
    .mono { font-family: var(--mono); }
    .dim { color: var(--soft); }
    .nowrap { white-space: nowrap; }
    header.masthead {
      border: 3px solid var(--ink);
      background: var(--ink);
      color: var(--paper);
      box-shadow: 8px 8px 0 var(--cyan);
      padding: 22px;
      margin-bottom: 26px;
    }
    .kicker {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin: 0;
      font-family: var(--mono);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--paper);
    }
    .kicker::before { content: ""; width: 12px; height: 12px; background: var(--lime); border: 2px solid var(--paper); }
    h1 {
      margin: 10px 0 8px;
      font-family: var(--display);
      font-size: clamp(34px, 7vw, 64px);
      font-weight: 900;
      line-height: 0.92;
      letter-spacing: -0.02em;
      text-transform: uppercase;
      color: var(--lime);
      overflow-wrap: anywhere;
    }
    .masthead-copy { margin: 0; max-width: 68ch; color: var(--paper); font-size: 15px; }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 10px;
      margin-top: 18px;
    }
    .meta-cell {
      border: 2px solid var(--paper);
      background: rgba(255, 253, 245, 0.08);
      padding: 8px 10px;
      min-width: 0;
    }
    .meta-cell .label {
      display: block;
      font-family: var(--mono);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--cyan);
    }
    .meta-cell .value {
      display: block;
      font-family: var(--mono);
      font-size: 12px;
      font-weight: 700;
      color: var(--paper);
      overflow-wrap: anywhere;
    }
    .verdict {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px 20px;
      border: 3px solid var(--ink);
      padding: 14px 18px;
      margin-bottom: 22px;
      box-shadow: 5px 5px 0 var(--ink);
    }
    .verdict-pass { background: var(--lime); color: var(--ink); }
    .verdict-warn { background: var(--amber); color: var(--ink); }
    .verdict-fail { background: var(--coral); color: var(--ink); }
    .verdict-label {
      font-family: var(--display);
      font-size: clamp(22px, 4vw, 32px);
      font-weight: 900;
      letter-spacing: -0.01em;
      text-transform: uppercase;
      line-height: 1;
    }
    .verdict-detail { font-weight: 700; font-size: 15px; }
    .scores {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 14px;
      margin-bottom: 24px;
    }
    .score-card {
      border: 2px solid var(--ink);
      background: var(--card);
      box-shadow: 5px 5px 0 var(--ink);
      padding: 14px 16px 16px;
    }
    .score-card .score-label {
      display: block;
      font-family: var(--mono);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--soft);
    }
    .score-card .score-value {
      display: block;
      margin-top: 6px;
      font-family: var(--mono);
      font-size: 38px;
      font-weight: 700;
      line-height: 1;
      color: var(--ink);
    }
    .score-card .score-note { margin: 8px 0 0; font-size: 12px; color: var(--soft); }
    .score-card.tone-danger { background: var(--coral); }
    .score-card.tone-danger .score-label, .score-card.tone-danger .score-note { color: var(--ink); }
    .score-card.tone-warn { background: var(--amber); }
    .score-card.tone-warn .score-label, .score-card.tone-warn .score-note { color: var(--ink); }
    .score-card.tone-ok { background: var(--emerald); }
    .score-card.tone-ok .score-label, .score-card.tone-ok .score-note { color: var(--ink); }
    .score-card.tone-accent { background: var(--lime); }
    .score-card.tone-accent .score-label, .score-card.tone-accent .score-note { color: var(--ink); }
    section { margin-top: 30px; }
    h2 {
      margin: 0 0 12px;
      font-family: var(--display);
      font-size: clamp(22px, 4vw, 30px);
      font-weight: 900;
      letter-spacing: -0.01em;
      text-transform: uppercase;
      color: var(--ink);
      line-height: 1;
    }
    .count-pill {
      display: inline-block;
      margin-left: 6px;
      border: 2px solid var(--ink);
      background: var(--lime);
      color: var(--ink);
      padding: 2px 8px;
      font-size: 13px;
      vertical-align: middle;
    }
    .table-wrap { overflow-x: auto; border: 2px solid var(--ink); background: var(--card); box-shadow: 5px 5px 0 var(--ink); }
    table { width: 100%; border-collapse: collapse; min-width: 720px; }
    th, td { text-align: left; vertical-align: top; padding: 12px 14px; border-bottom: 2px solid var(--ink); }
    th {
      background: var(--muted);
      font-family: var(--mono);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--ink);
      border-bottom: 3px solid var(--ink);
    }
    tr:last-child td { border-bottom: 0; }
    tbody tr:nth-child(even) { background: var(--paper); }
    .badge {
      display: inline-block;
      border: 2px solid var(--ink);
      padding: 2px 7px;
      font-family: var(--mono);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.1em;
      line-height: 1.5;
      color: var(--ink);
      white-space: nowrap;
    }
    .badge-critical { background: var(--coral); }
    .badge-warning { background: var(--amber); }
    .badge-pass { background: var(--emerald); }
    .rule-title { font-weight: 700; color: var(--ink); }
    .rule-desc { margin: 6px 0 0; font-size: 13px; color: var(--soft); max-width: 78ch; }
    .rule-fix { margin: 8px 0 0; font-size: 13px; color: var(--text); max-width: 78ch; }
    .rule-fix .mono {
      display: inline-block;
      border: 2px solid var(--ink);
      background: var(--lime);
      color: var(--ink);
      padding: 1px 5px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      margin-right: 4px;
    }
    .count { margin-top: 6px; font-size: 12px; }
    .rule-code { margin-top: 6px; font-size: 11px; color: var(--soft); }
    .location { margin-top: 4px; font-size: 12px; font-weight: 700; color: var(--ink); overflow-wrap: anywhere; }
    .finding-message { margin: 0; font-size: 14px; color: var(--ink); }
    .snippet {
      margin: 8px 0 0;
      border: 2px solid var(--ink);
      background: var(--muted);
      color: var(--ink);
      padding: 8px 10px;
      overflow-x: auto;
      font-family: var(--mono);
      font-size: 12px;
      line-height: 1.5;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
    .snippet code { font-family: inherit; }
    .celebration {
      border: 3px solid var(--ink);
      background: var(--lime);
      color: var(--ink);
      box-shadow: 8px 8px 0 var(--ink);
      padding: 22px;
    }
    .celebration-kicker { margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.16em; }
    .celebration-title {
      margin: 8px 0 6px;
      font-family: var(--display);
      font-size: clamp(30px, 6vw, 48px);
      font-weight: 900;
      line-height: 0.95;
      text-transform: uppercase;
      letter-spacing: -0.02em;
    }
    .celebration-copy { margin: 0; max-width: 72ch; font-weight: 700; font-size: 15px; }
    footer {
      margin-top: 36px;
      border-top: 3px solid var(--ink);
      padding-top: 14px;
      font-family: var(--mono);
      font-size: 11px;
      color: var(--soft);
      display: flex;
      flex-wrap: wrap;
      gap: 6px 18px;
      justify-content: space-between;
    }
    @media (max-width: 560px) {
      .page { padding: 16px 12px 40px; }
      header.masthead { padding: 16px; }
      th, td { padding: 10px; }
    }
  </style>
</head>
<body>
  <div class="page">
    <header class="masthead">
      <p class="kicker">AgentVault Audit CLI · v${escapeHtml(report.meta.version)}</p>
      <h1>Audit Report</h1>
      <p class="masthead-copy">Static checks for hardcoded colors, unused design tokens, deprecated utilities, missing labels, leaked secrets and leftover stubs. Zero API keys, zero network calls.</p>
      <div class="meta-grid">
        <div class="meta-cell"><span class="label">Generated (UTC)</span><span class="value">${generated}</span></div>
        <div class="meta-cell"><span class="label">Root</span><span class="value">${escapeHtml(report.meta.root)}</span></div>
        <div class="meta-cell"><span class="label">Files scanned</span><span class="value">${escapeHtml(report.meta.filesScanned)}</span></div>
        <div class="meta-cell"><span class="label">Duration</span><span class="value">${escapeHtml(report.meta.durationMs)} ms · Node ${escapeHtml(report.meta.node)}</span></div>
      </div>
    </header>

    <div class="verdict verdict-${verdict.tone}" role="status">
      <span class="verdict-label">${escapeHtml(verdict.label)}</span>
      <span class="verdict-detail">${escapeHtml(verdict.detail)}</span>
    </div>

    <section class="scores" aria-label="Summary scores">
      <div class="score-card tone-accent">
        <span class="score-label">Score</span>
        <span class="score-value">${escapeHtml(report.summary.score)}<span aria-hidden="true">/100</span></span>
        <p class="score-note">100 minus 25 per critical and 5 per warning.</p>
      </div>
      <div class="score-card tone-${criticalTone}">
        <span class="score-label">Critical</span>
        <span class="score-value">${escapeHtml(report.summary.critical)}</span>
        <p class="score-note">Must be fixed before shipping.</p>
      </div>
      <div class="score-card tone-${warningTone}">
        <span class="score-label">Warnings</span>
        <span class="score-value">${escapeHtml(report.summary.warning)}</span>
        <p class="score-note">Clean up after criticals are clear.</p>
      </div>
      <div class="score-card">
        <span class="score-label">Rules passed</span>
        <span class="score-value">${escapeHtml(report.summary.rulesPassed)}/${escapeHtml(report.summary.rulesTotal)}</span>
        <p class="score-note">AV001–AV006 in this run.</p>
      </div>
    </section>

    <section aria-labelledby="rules-heading">
      <h2 id="rules-heading">Rule breakdown</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Code</th>
              <th scope="col">Rule &amp; remediation</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>${ruleRows}
          </tbody>
        </table>
      </div>
    </section>

    ${renderFindingsSection(report)}

    <footer>
      <span>Generated by ${escapeHtml(report.meta.tool)} v${escapeHtml(report.meta.version)}</span>
      <span>${escapeHtml(testCount)} finding${testCount === 1 ? "" : "s"} · self-contained report · no external assets</span>
    </footer>
  </div>
</body>
</html>
`;
}
