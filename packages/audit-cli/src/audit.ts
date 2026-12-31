import fs from "node:fs";
import { performance } from "node:perf_hooks";
import path from "node:path";
import {
  createIgnoreFilter,
  EMPTY_IGNORE_CONFIG,
  findIgnoreConfigPath,
  isFindingIgnored,
  loadIgnoreConfig,
  type IgnoreConfig,
} from "./ignore.js";
import { allRules } from "./rules/index.js";
import { TOKENS_FILE } from "./rules/shared.js";
import { determinePathBase, ScanError, scanRepository } from "./scanner.js";
import type { AuditReport, Finding, Rule, RuleSummary, ScanContext, ScanFile } from "./types.js";
import { CLI_NAME, CLI_VERSION } from "./version.js";

export interface AuditOptions {
  /** Directory used as the base for logical scan paths; auto-detected when omitted. */
  pathBase?: string;
  /** Explicit token CSS file path (absolute or relative to cwd); defaults to src/styles/tokens.css. */
  tokensPath?: string;
  /** Explicit ignore config path; auto-discovered when omitted. */
  configPath?: string;
  /** Pre-built ignore config (mainly for programmatic tests). */
  ignoreConfig?: IgnoreConfig;
}

function compareFindings(a: Finding, b: Finding): number {
  if (a.file !== b.file) return a.file < b.file ? -1 : 1;
  if (a.line !== b.line) return a.line - b.line;
  if (a.column !== b.column) return a.column - b.column;
  if (a.code !== b.code) return a.code < b.code ? -1 : 1;
  if (a.message !== b.message) return a.message < b.message ? -1 : 1;
  return 0;
}

function summarizeRules(rules: Rule[], findings: Finding[]): RuleSummary[] {
  return rules.map((rule) => {
    const own = findings.filter((finding) => finding.code === rule.code);
    const critical = own.filter((finding) => finding.severity === "critical").length;
    const warning = own.filter((finding) => finding.severity === "warning").length;
    return {
      code: rule.code,
      title: rule.title,
      severity: rule.severity,
      description: rule.description,
      remediation: rule.remediation,
      count: own.length,
      critical,
      warning,
      passed: own.length === 0,
    };
  });
}

function logicalPathFrom(pathBase: string, absolutePath: string): string {
  const relative = path.relative(pathBase, absolutePath);
  if (relative === "") return path.basename(absolutePath);
  return relative.split(path.sep).join("/");
}

function attachTokensFile(context: ScanContext, pathBase: string, explicitPath: string | undefined): void {
  if (explicitPath === undefined) {
    context.tokensPath = TOKENS_FILE;
    return;
  }
  const absolute = path.resolve(explicitPath);
  let stats: fs.Stats;
  try {
    stats = fs.statSync(absolute);
  } catch {
    throw new ScanError(`Tokens file does not exist or cannot be read: ${absolute}`);
  }
  if (!stats.isFile()) {
    throw new ScanError(`Tokens path is not a file: ${absolute}`);
  }
  let content: string;
  try {
    content = fs.readFileSync(absolute, "utf8");
  } catch {
    throw new ScanError(`Unable to read tokens file: ${absolute}`);
  }
  const logical = logicalPathFrom(pathBase, absolute);
  const tokensFile: ScanFile = {
    path: logical,
    ext: path.extname(absolute).toLowerCase(),
    base: path.basename(absolute),
    content,
  };
  context.files = context.files.filter((file) => file.path !== logical);
  context.files.push(tokensFile);
  context.files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  context.tokensPath = logical;
}

/**
 * Scan a repository root and run every rule. Deterministic: findings are
 * ordered by file, line, column, then rule code.
 */
export function runAudit(root: string, rules: Rule[] = allRules, options: AuditOptions = {}): AuditReport {
  const started = performance.now();
  const resolvedRoot = path.resolve(root);
  const pathBase = options.pathBase ? path.resolve(options.pathBase) : determinePathBase(resolvedRoot);
  const context = scanRepository(resolvedRoot, { pathBase });
  attachTokensFile(context, pathBase, options.tokensPath);

  let ignoreConfig = options.ignoreConfig;
  if (ignoreConfig === undefined) {
    const configPath = options.configPath ?? findIgnoreConfigPath(resolvedRoot);
    ignoreConfig = configPath === null ? EMPTY_IGNORE_CONFIG : loadIgnoreConfig(configPath);
  }
  const ignoreFilter = createIgnoreFilter(context.files, ignoreConfig);

  const rawFindings: Finding[] = [];
  for (const rule of rules) {
    rawFindings.push(...rule.run(context));
  }
  const findings = rawFindings.filter((finding) => !isFindingIgnored(finding, ignoreFilter));
  findings.sort(compareFindings);

  const ruleSummaries = summarizeRules(rules, findings);
  const critical = findings.filter((finding) => finding.severity === "critical").length;
  const warning = findings.filter((finding) => finding.severity === "warning").length;
  const rulesPassed = ruleSummaries.filter((rule) => rule.passed).length;
  const durationMs = Math.max(0, Math.round(performance.now() - started));
  const score = Math.max(0, 100 - critical * 25 - warning * 5);

  return {
    meta: {
      tool: CLI_NAME,
      version: CLI_VERSION,
      generatedAt: new Date().toISOString(),
      durationMs,
      root: resolvedRoot,
      filesScanned: context.files.length,
      node: process.version,
    },
    summary: {
      total: findings.length,
      critical,
      warning,
      rulesPassed,
      rulesTotal: ruleSummaries.length,
      score,
      status: critical > 0 ? "critical" : warning > 0 ? "warnings" : "passed",
    },
    rules: ruleSummaries,
    findings,
  };
}
