import fs from "node:fs";
import path from "node:path";
import { runAudit } from "./audit.js";
import { renderGithubReport } from "./reporters/github.js";
import { renderHtmlReport } from "./reporters/html.js";
import { renderJsonReport } from "./reporters/json.js";
import { formatTerminalReport } from "./reporters/terminal.js";
import { allRules, findRule } from "./rules/index.js";
import type { AuditReport, Rule } from "./types.js";
import { CLI_NAME, CLI_VERSION } from "./version.js";

export class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UsageError";
  }
}

export type ReportFormat = "terminal" | "json" | "html" | "github";

export interface CliOptions {
  root?: string;
  tokens?: string;
  format?: ReportFormat;
  out?: string;
  json?: string;
  html?: string;
  rules?: string;
  noHtml: boolean;
  failOnWarnings: boolean;
  readonly?: boolean;
  help: boolean;
  version: boolean;
}

export interface RunIo {
  cwd?: string;
  stdout?: (line: string) => void;
  stderr?: (line: string) => void;
  color?: boolean;
}

export const HELP_TEXT = `${CLI_NAME} v${CLI_VERSION}

Static auditor for React and Tailwind projects. Zero API keys, zero network calls.

Usage:
  node packages/audit-cli/dist/cli.js [options]
  npm run audit

Options:
  --target <path>              Directory to audit (default: walk up from cwd to package.json + SPEC.md)
  --root <path>                Alias for --target (kept for backwards compatibility)
  --tokens <path>              Token source CSS file (default: src/styles/tokens.css)
  --rules <codes>              Run only these rules, comma separated (example: AV004,AV005)
  --format <terminal|json|html> Single report format written to stdout, or to --out
  --format github              GitHub Actions annotations on the exact file and line
  --out <file>                 Destination file for the selected --format report
  --json <path>                Legacy JSON report path (default: <target>/reports/audit-report.json)
  --html <path>                Legacy HTML report path (default: <target>/reports/audit-report.html)
  --no-html                    Skip the legacy HTML report
  --strict                     Exit 1 on warnings too (alias: --fail-on-warnings)
  --fail-on-warnings           Exit 1 on warnings even when there are no critical findings
  --readonly                   Read-only mode: never writes files inside --target
  --help, -h                   Show this help and exit 0
  --version, -v                Print the CLI version and exit 0

Ignore support:
  agentvault.audit.json        Found by walking up from the target; supports ignore/allow/allowlist
                               entries, rule codes, file globs and {"rule":"AV001","file":"src/legacy/**"}.
  // audit-ignore [AV###]       Ignore findings on this line, or the next line for a standalone comment.
  // audit-ignore-next-line     Ignore findings on the following line (optional AV### scope).

Output:
  Default (no --format): terminal summary on stdout plus JSON and HTML files in <target>/reports/.
  --format json|html: report on stdout, or written to --out when provided.
  --readonly: skips writes inside the scan target; explicit --out outside the target still works.

Exit codes:
  0  No critical findings (warnings allowed unless --strict / --fail-on-warnings)
  1  At least one critical finding, or warnings when --strict / --fail-on-warnings is set
  2  Usage or scan error (invalid path, unreadable file, bad flag, invalid ignore config)

Rules:
  AV001  critical  Hardcoded colors outside src/styles/tokens.css
  AV002  warning   Unused semantic design tokens
  AV003  warning   Deprecated Tailwind v3 utilities / invalid class typos
  AV004  critical  Missing image alt / unlabeled icon-only buttons
  AV005  critical  Leaked secrets, committed .env files, unsafe sinks
  AV006  warning   Dead links and leftover stubs
`;

const VALUE_FLAGS = new Set([
  "--root",
  "--target",
  "--tokens",
  "--rules",
  "--format",
  "--out",
  "--json",
  "--html",
]);

const PATH_VALUE_FLAGS = new Set(["--root", "--target", "--tokens", "--out", "--json", "--html"]);

function missingValueMessage(flag: string): string {
  return PATH_VALUE_FLAGS.has(flag) ? `Option ${flag} requires a path value.` : `Option ${flag} requires a value.`;
}

const REPORT_FORMATS = new Set<ReportFormat>(["terminal", "json", "html", "github"]);

function applyValueOption(options: CliOptions, flag: string, value: string): void {
  if (flag === "--root" || flag === "--target") {
    options.root = value;
    return;
  }
  if (flag === "--tokens") {
    options.tokens = value;
    return;
  }
  if (flag === "--rules") {
    options.rules = value;
    return;
  }
  if (flag === "--format") {
    if (!REPORT_FORMATS.has(value as ReportFormat)) {
      throw new UsageError(`Invalid --format value "${value}". Expected terminal, json, html or github.`);
    }
    options.format = value as ReportFormat;
    return;
  }
  if (flag === "--out") {
    options.out = value;
    return;
  }
  if (flag === "--json") {
    options.json = value;
    return;
  }
  if (flag === "--html") {
    options.html = value;
  }
}

/** Turn a `--rules` value into rule modules, in stable code order. */
export function selectRules(value: string | undefined): Rule[] {
  if (value === undefined) return allRules;
  const codes = new Set(
    value
      .split(",")
      .map((code) => code.trim().toUpperCase())
      .filter((code) => code !== ""),
  );
  if (codes.size === 0) throw new UsageError("Option --rules requires at least one rule code.");
  for (const code of codes) {
    if (findRule(code) === undefined) {
      throw new UsageError(`Unknown rule "${code}". Available: ${allRules.map((rule) => rule.code).join(", ")}.`);
    }
  }
  return allRules.filter((rule) => codes.has(rule.code));
}

const FORMAT_LABELS: Record<ReportFormat, string> = {
  terminal: "Terminal",
  json: "JSON",
  html: "HTML",
  github: "GitHub",
};

function renderReport(report: AuditReport, format: Exclude<ReportFormat, "terminal">): string {
  if (format === "json") return renderJsonReport(report);
  if (format === "html") return renderHtmlReport(report);
  return renderGithubReport(report);
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    noHtml: false,
    failOnWarnings: false,
    help: false,
    version: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index] ?? "";
    if (arg === "--help" || arg === "-h") {
      options.help = true;
      continue;
    }
    if (arg === "--version" || arg === "-v") {
      options.version = true;
      continue;
    }
    if (arg === "--no-html") {
      options.noHtml = true;
      continue;
    }
    if (arg === "--fail-on-warnings" || arg === "--strict") {
      options.failOnWarnings = true;
      continue;
    }
    if (arg === "--readonly") {
      options.readonly = true;
      continue;
    }
    if (VALUE_FLAGS.has(arg)) {
      const value = argv[index + 1];
      if (value === undefined || value === "") {
        throw new UsageError(missingValueMessage(arg));
      }
      index += 1;
      applyValueOption(options, arg, value);
      continue;
    }
    const equalsIndex = arg.indexOf("=");
    if (equalsIndex > 0) {
      const flag = arg.slice(0, equalsIndex);
      const value = arg.slice(equalsIndex + 1);
      if (VALUE_FLAGS.has(flag)) {
        if (value === "") throw new UsageError(missingValueMessage(flag));
        applyValueOption(options, flag, value);
        continue;
      }
    }
    if (arg.startsWith("-")) {
      throw new UsageError(`Unknown option: ${arg}`);
    }
    throw new UsageError(`Unexpected argument: ${arg}`);
  }
  return options;
}

/** Walk up from a directory to find the repo root (package.json + SPEC.md). */
export function discoverRoot(cwd: string): string {
  let current = path.resolve(cwd);
  let packageOnly: string | null = null;
  for (;;) {
    const hasPackage = fs.existsSync(path.join(current, "package.json"));
    const hasSpec = fs.existsSync(path.join(current, "SPEC.md"));
    if (hasPackage && hasSpec) return current;
    if (hasPackage && packageOnly === null) packageOnly = current;
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return packageOnly ?? path.resolve(cwd);
}

export function resolveRoot(explicit: string | undefined, cwd: string): string {
  if (explicit === undefined) return discoverRoot(cwd);
  const candidate = path.resolve(cwd, explicit);
  let stats: fs.Stats;
  try {
    stats = fs.statSync(candidate);
  } catch {
    throw new UsageError(`Scan target does not exist: ${candidate}`);
  }
  if (!stats.isDirectory()) {
    throw new UsageError(`Scan target is not a directory: ${candidate}`);
  }
  return candidate;
}

function resolveTokensPath(explicit: string | undefined, cwd: string): string | undefined {
  if (explicit === undefined) return undefined;
  const candidate = path.resolve(cwd, explicit);
  let stats: fs.Stats;
  try {
    stats = fs.statSync(candidate);
  } catch {
    throw new UsageError(`Tokens file does not exist: ${candidate}`);
  }
  if (!stats.isFile()) {
    throw new UsageError(`Tokens path is not a file: ${candidate}`);
  }
  return candidate;
}

function writeReportFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

function isInsideDirectory(directory: string, candidate: string): boolean {
  const relative = path.relative(path.resolve(directory), path.resolve(candidate));
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function defaultColorEnabled(): boolean {
  return process.env.NO_COLOR === undefined && process.stdout.isTTY === true;
}

function inferFormatFromOut(out: string | undefined): ReportFormat | undefined {
  if (out === undefined) return undefined;
  const extension = path.extname(out).toLowerCase();
  if (extension === ".json") return "json";
  if (extension === ".html" || extension === ".htm") return "html";
  return "terminal";
}

function exitCodeFor(report: { summary: { critical: number; warning: number } }, failOnWarnings: boolean): number {
  if (report.summary.critical > 0) return 1;
  if (failOnWarnings && report.summary.warning > 0) return 1;
  return 0;
}

export function runCli(argv: string[], io: RunIo = {}): number {
  const cwd = io.cwd ?? process.cwd();
  const stdout = io.stdout ?? ((line: string) => process.stdout.write(`${line}\n`));
  const stderr = io.stderr ?? ((line: string) => process.stderr.write(`${line}\n`));

  try {
    const options = parseArgs(argv);
    if (options.help) {
      stdout(HELP_TEXT);
      return 0;
    }
    if (options.version) {
      stdout(`${CLI_NAME} v${CLI_VERSION}`);
      return 0;
    }

    const targetRoot = resolveRoot(options.root, cwd);
    const tokensPath = resolveTokensPath(options.tokens, cwd);
    const report = runAudit(targetRoot, selectRules(options.rules), { tokensPath });
    const readonly = options.readonly === true;
    const color = io.color ?? defaultColorEnabled();

    const writeReport = (filePath: string, content: string): boolean => {
      if (readonly && isInsideDirectory(targetRoot, filePath)) return false;
      writeReportFile(filePath, content);
      return true;
    };

    let format = options.format;
    if (format === undefined) format = inferFormatFromOut(options.out);
    if (format !== undefined) {
      let destination = options.out;
      if (destination === undefined) {
        if (format === "json" && options.json !== undefined) destination = options.json;
        if (format === "html" && options.html !== undefined) destination = options.html;
      }
      const outPath = destination === undefined ? null : path.resolve(cwd, destination);
      const label = FORMAT_LABELS[format];

      if (format === "terminal") {
        const terminalReport = formatTerminalReport(report, color);
        stdout(terminalReport.replace(/\n$/, ""));
        if (outPath !== null) {
          const written = writeReport(outPath, formatTerminalReport(report, false));
          stdout(
            written
              ? `Terminal report: ${outPath}`
              : "Terminal report: skipped (--readonly does not write inside the scan target)",
          );
        }
      } else {
        const content = renderReport(report, format);
        if (outPath !== null) {
          const written = writeReport(outPath, content);
          stdout(
            written
              ? `${label} report: ${outPath}`
              : `${label} report: skipped (--readonly does not write inside the scan target)`,
          );
        } else {
          stdout(content.replace(/\n$/, ""));
        }
      }
      return exitCodeFor(report, options.failOnWarnings);
    }

    // Legacy default mode (SPEC §13): terminal summary on stdout plus JSON and HTML files.
    const jsonPath =
      options.json !== undefined
        ? path.resolve(cwd, options.json)
        : path.join(targetRoot, "reports", "audit-report.json");
    const jsonWritten = writeReport(jsonPath, renderJsonReport(report));

    let htmlPath: string | null = null;
    let htmlWritten = false;
    if (!options.noHtml) {
      htmlPath =
        options.html !== undefined
          ? path.resolve(cwd, options.html)
          : path.join(targetRoot, "reports", "audit-report.html");
      htmlWritten = writeReport(htmlPath, renderHtmlReport(report));
    }

    const summary = formatTerminalReport(report, color).replace(/\n$/, "");
    stdout(summary);
    stdout(
      jsonWritten
        ? `JSON report: ${jsonPath}`
        : "JSON report: skipped (--readonly does not write inside the scan target)",
    );
    if (options.noHtml) {
      stdout("HTML report: skipped (--no-html)");
    } else if (htmlPath !== null) {
      stdout(
        htmlWritten
          ? `HTML report: ${htmlPath}`
          : "HTML report: skipped (--readonly does not write inside the scan target)",
      );
    }

    return exitCodeFor(report, options.failOnWarnings);
  } catch (error) {
    if (error instanceof UsageError) {
      stderr(`Error: ${error.message}`);
      stderr("Run with --help for usage.");
    } else {
      const message = error instanceof Error ? error.message : String(error);
      stderr(`Scan error: ${message}`);
    }
    return 2;
  }
}
