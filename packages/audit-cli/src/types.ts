export type Severity = "critical" | "warning";

export type RuleCode = "AV001" | "AV002" | "AV003" | "AV004" | "AV005" | "AV006";

/** One text file loaded by the scanner. Paths are relative to the scan root with forward slashes. */
export interface ScanFile {
  path: string;
  ext: string;
  base: string;
  content: string;
}

/** Shared input handed to every rule. */
export interface ScanContext {
  root: string;
  files: ScanFile[];
  /**
   * Logical path of the token source used by AV002. Defaults to
   * `src/styles/tokens.css`; set by runAudit when `--tokens` is provided.
   */
  tokensPath?: string;
}

export interface Finding {
  code: RuleCode;
  severity: Severity;
  rule: string;
  file: string;
  line: number;
  column: number;
  message: string;
  snippet: string;
}

export interface Rule {
  code: RuleCode;
  title: string;
  severity: Severity;
  description: string;
  remediation: string;
  run: (context: ScanContext) => Finding[];
}

export interface RuleSummary {
  code: RuleCode;
  title: string;
  severity: Severity;
  description: string;
  remediation: string;
  count: number;
  critical: number;
  warning: number;
  passed: boolean;
}

export interface ReportMeta {
  tool: string;
  version: string;
  generatedAt: string;
  durationMs: number;
  root: string;
  filesScanned: number;
  node: string;
}

export interface ReportSummary {
  total: number;
  critical: number;
  warning: number;
  rulesPassed: number;
  rulesTotal: number;
  score: number;
  status: "passed" | "warnings" | "critical";
}

export interface AuditReport {
  meta: ReportMeta;
  summary: ReportSummary;
  rules: RuleSummary[];
  findings: Finding[];
}

