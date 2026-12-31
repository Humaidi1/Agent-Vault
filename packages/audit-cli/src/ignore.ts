import fs from "node:fs";
import path from "node:path";
import { ScanError } from "./scanner.js";
import type { Finding, ScanFile } from "./types.js";

export interface CompiledGlob {
  regex: RegExp;
  matchBasename: boolean;
}

export interface IgnoreEntry {
  /** Rule codes this entry applies to; null means every rule. */
  codes: Set<string> | null;
  /** File globs this entry applies to; null means every file. */
  files: CompiledGlob[] | null;
  /** 1-based lines this entry applies to; null means every line. */
  lines: Set<number> | null;
  /** Optional case-sensitive substring that must appear in the finding message. */
  message: string | null;
}

export interface IgnoreConfig {
  disabledRules: Set<string>;
  entries: IgnoreEntry[];
}

export interface InlineIgnoreDirective {
  all: boolean;
  codes: Set<string>;
}

/** file path -> 1-based line -> union of inline directives for that line. */
export type InlineIgnoreMap = Map<string, Map<number, InlineIgnoreDirective>>;

export interface IgnoreFilter {
  disabledRules: Set<string>;
  entries: IgnoreEntry[];
  inline: InlineIgnoreMap;
}

export const EMPTY_IGNORE_CONFIG: IgnoreConfig = {
  disabledRules: new Set<string>(),
  entries: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeCode(value: string): string {
  return value.trim().toUpperCase();
}

function isRuleCode(value: string): boolean {
  return /^AV\d{3}$/i.test(value.trim());
}

function toCodeSet(value: unknown): Set<string> | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "") return null;
    return new Set([normalizeCode(trimmed)]);
  }
  if (Array.isArray(value)) {
    const codes = new Set<string>();
    for (const item of value) {
      if (typeof item === "string" && item.trim() !== "") codes.add(normalizeCode(item));
    }
    return codes.size === 0 ? null : codes;
  }
  return null;
}

function toStringList(value: unknown): string[] {
  if (typeof value === "string") return value.trim() === "" ? [] : [value.trim()];
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string" && item.trim() !== "").map((item) => item.trim());
  }
  return [];
}

function toLineSet(value: unknown): Set<number> | null {
  const numbers = Array.isArray(value) ? value : [value];
  const lines = new Set<number>();
  for (const entry of numbers) {
    if (typeof entry === "number" && Number.isInteger(entry) && entry > 0) lines.add(entry);
    if (typeof entry === "string" && /^\d+$/.test(entry.trim())) lines.add(Number(entry.trim()));
  }
  return lines.size === 0 ? null : lines;
}

/** Compile a small, dependency-free glob (`*`, `**`, `?`, `[abc]`). */
export function compileGlob(pattern: string): CompiledGlob {
  const normalized = pattern.replace(/\\/g, "/").replace(/^\.\//, "");
  const matchBasename = !normalized.includes("/");
  let source = "^";
  for (let index = 0; index < normalized.length; index += 1) {
    const char = normalized[index] ?? "";
    if (char === "*") {
      const next = normalized[index + 1];
      if (next === "*") {
        const after = normalized[index + 2];
        if (after === "/") {
          source += "(?:.*/)?";
          index += 2;
        } else {
          source += ".*";
          index += 1;
        }
      } else {
        source += "[^/]*";
      }
      continue;
    }
    if (char === "?") {
      source += "[^/]";
      continue;
    }
    if (char === "[") {
      const end = normalized.indexOf("]", index + 1);
      if (end === -1) {
        source += "\\[";
      } else {
        source += normalized.slice(index, end + 1);
        index = end;
      }
      continue;
    }
    source += char.replace(/[.+^${}()|\\]/g, "\\$&");
  }
  source += "$";
  return { regex: new RegExp(source), matchBasename };
}

function compileFiles(value: unknown): CompiledGlob[] | null {
  const patterns = toStringList(value);
  if (patterns.length === 0) return null;
  return patterns.map(compileGlob);
}

function isRecordEntry(value: Record<string, unknown>): boolean {
  return [
    "rule",
    "rules",
    "code",
    "codes",
    "file",
    "files",
    "path",
    "paths",
    "glob",
    "globs",
    "pattern",
    "patterns",
    "line",
    "lines",
    "message",
  ].some((key) => key in value);
}

function addRuleFilters(
  target: IgnoreConfig,
  value: unknown,
  defaultCodes: Set<string> | null,
): void {
  if (value === undefined || value === null) return;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "") return;
    if (isRuleCode(trimmed)) {
      target.entries.push({
        codes: new Set([normalizeCode(trimmed)]),
        files: null,
        lines: null,
        message: null,
      });
    } else {
      target.entries.push({
        codes: defaultCodes,
        files: compileFiles(trimmed),
        lines: null,
        message: null,
      });
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) addRuleFilters(target, item, defaultCodes);
    return;
  }
  if (!isRecord(value)) return;
  if (!isRecordEntry(value)) {
    // Shorthand maps: { "AV001": ["src/legacy/**"], "AV006": false } or { files: [...] }.
    for (const [key, child] of Object.entries(value)) {
      if (isRuleCode(key)) {
        if (child === false || child === "off" || child === "ignore" || child === "disabled") {
          target.disabledRules.add(normalizeCode(key));
        } else if (typeof child === "string" || Array.isArray(child)) {
          addRuleFilters(target, { rules: [key], files: child }, defaultCodes);
        } else if (isRecord(child)) {
          addRuleFilters(target, { ...child, rules: child.rules ?? child.codes ?? [key] }, defaultCodes);
        }
      } else if (key === "rules" || key === "codes") {
        const codes = toCodeSet(child);
        const filesValue = value.files ?? value.paths ?? value.patterns;
        if (codes !== null && filesValue !== undefined) {
          target.entries.push({
            codes,
            files: compileFiles(filesValue),
            lines: toLineSet(value.lines ?? value.line),
            message: typeof value.message === "string" ? value.message : null,
          });
        }
      } else if (key === "files" || key === "paths" || key === "patterns") {
        const files = compileFiles(child);
        if (files !== null) {
          target.entries.push({
            codes: toCodeSet(value.rules ?? value.codes) ?? defaultCodes,
            files,
            lines: toLineSet(value.lines ?? value.line),
            message: typeof value.message === "string" ? value.message : null,
          });
        }
      }
    }
    return;
  }

  const rawRules = value.rule ?? value.rules ?? value.code ?? value.codes;
  const codes = toCodeSet(rawRules) ?? defaultCodes;
  const rawFiles = value.file ?? value.files ?? value.path ?? value.paths ?? value.glob ?? value.globs ?? value.pattern ?? value.patterns;
  const files = rawFiles === undefined ? null : compileFiles(rawFiles);
  const lines = toLineSet(value.lines ?? value.line);
  const message = typeof value.message === "string" && value.message !== "" ? value.message : null;
  target.entries.push({ codes, files, lines, message });
}

/** Parse the JSON object stored in `agentvault.audit.json`. */
export function parseIgnoreConfig(raw: unknown): IgnoreConfig {
  if (raw === null || raw === undefined) return { disabledRules: new Set<string>(), entries: [] };
  if (!isRecord(raw)) {
    throw new ScanError("agentvault.audit.json must contain a JSON object.");
  }
  const config: IgnoreConfig = { disabledRules: new Set<string>(), entries: [] };

  for (const key of ["ignore", "ignores", "allow", "allowlist", "exclude", "excludes"] as const) {
    if (key in raw) addRuleFilters(config, raw[key], null);
  }

  if (Array.isArray(raw.rules) || typeof raw.rules === "string") {
    for (const code of toStringList(raw.rules)) {
      if (isRuleCode(code)) config.disabledRules.add(normalizeCode(code));
    }
  } else if (isRecord(raw.rules)) {
    for (const [code, value] of Object.entries(raw.rules)) {
      if (!isRuleCode(code)) continue;
      if (value === false || value === "off" || value === "ignore" || value === "disabled") {
        config.disabledRules.add(normalizeCode(code));
      } else if (value === true) {
        continue;
      } else if (typeof value === "string" || Array.isArray(value)) {
        addRuleFilters(config, { rules: [code], files: value }, null);
      } else if (isRecord(value)) {
        addRuleFilters(config, { ...value, rules: value.rules ?? value.codes ?? [code] }, null);
      }
    }
  }

  for (const key of ["ignoreRules", "disabledRules"] as const) {
    if (!(key in raw)) continue;
    for (const code of toStringList(raw[key])) {
      if (isRuleCode(code)) config.disabledRules.add(normalizeCode(code));
    }
  }
  for (const key of ["ignoreFiles", "excludeFiles"] as const) {
    if (!(key in raw)) continue;
    const files = compileFiles(raw[key]);
    if (files !== null) config.entries.push({ codes: null, files, lines: null, message: null });
  }

  return config;
}

/** Walk up from the scan target to find the nearest agentvault.audit.json. */
export function findIgnoreConfigPath(startDirectory: string): string | null {
  let current = path.resolve(startDirectory);
  for (;;) {
    const candidate = path.join(current, "agentvault.audit.json");
    try {
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch {
      // Missing config at this level is normal; keep walking.
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return null;
}

export function loadIgnoreConfig(configPath: string): IgnoreConfig {
  let text: string;
  try {
    text = fs.readFileSync(configPath, "utf8");
  } catch {
    throw new ScanError(`Unable to read ignore config: ${configPath}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new ScanError(`Invalid JSON in ${path.basename(configPath)}: ${message}`);
  }
  return parseIgnoreConfig(parsed);
}

const INLINE_DIRECTIVE_PATTERN = /(?:\/\/|\/\*)\s*(audit-ignore(?:-next-line|-line)?)\b([^\n]*)/gi;

/** Collect `// audit-ignore` and `// audit-ignore-next-line` directives per file. */
export function collectInlineIgnores(files: ScanFile[]): InlineIgnoreMap {
  const result: InlineIgnoreMap = new Map();
  for (const file of files) {
    const lines = file.content.split(/\r?\n/);
    const perLine = new Map<number, InlineIgnoreDirective>();
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
      const line = lines[lineIndex] ?? "";
      const pattern = new RegExp(INLINE_DIRECTIVE_PATTERN.source, INLINE_DIRECTIVE_PATTERN.flags);
      let match = pattern.exec(line);
      while (match !== null) {
        const directive = (match[1] ?? "").toLowerCase();
        const rest = (match[2] ?? "").split("*/")[0] ?? "";
        const codes = new Set<string>();
        const codePattern = /AV\d{3}/gi;
        let codeMatch = codePattern.exec(rest);
        while (codeMatch !== null) {
          codes.add(normalizeCode(codeMatch[0]));
          codeMatch = codePattern.exec(rest);
        }
        const prefix = line.slice(0, match.index).trim();
        const ownLine = prefix === "" || prefix === "{" || prefix === "*";
        let targetLine: number;
        if (directive === "audit-ignore-next-line") {
          targetLine = lineIndex + 2;
        } else if (directive === "audit-ignore-line") {
          targetLine = lineIndex + 1;
        } else {
          targetLine = ownLine ? lineIndex + 2 : lineIndex + 1;
        }
        if (targetLine >= 1 && targetLine <= lines.length) {
          const existing = perLine.get(targetLine);
          if (existing === undefined) {
            perLine.set(targetLine, { all: codes.size === 0, codes });
          } else if (codes.size === 0) {
            existing.all = true;
          } else {
            for (const code of codes) existing.codes.add(code);
          }
        }
        match = pattern.exec(line);
      }
    }
    if (perLine.size > 0) result.set(file.path, perLine);
  }
  return result;
}

export function createIgnoreFilter(files: ScanFile[], config: IgnoreConfig): IgnoreFilter {
  return {
    disabledRules: config.disabledRules,
    entries: config.entries,
    inline: collectInlineIgnores(files),
  };
}

function matchesGlob(glob: CompiledGlob, filePath: string): boolean {
  if (glob.matchBasename) {
    return glob.regex.test(path.posix.basename(filePath)) || glob.regex.test(filePath);
  }
  return glob.regex.test(filePath);
}

function matchesEntry(entry: IgnoreEntry, finding: Finding): boolean {
  if (entry.codes !== null && !entry.codes.has(finding.code)) return false;
  if (entry.files !== null && !entry.files.some((glob) => matchesGlob(glob, finding.file))) return false;
  if (entry.lines !== null && !entry.lines.has(finding.line)) return false;
  if (entry.message !== null && !finding.message.includes(entry.message)) return false;
  return true;
}

export function isFindingIgnored(finding: Finding, filter: IgnoreFilter): boolean {
  if (filter.disabledRules.has(finding.code)) return true;
  for (const entry of filter.entries) {
    if (matchesEntry(entry, finding)) return true;
  }
  const perLine = filter.inline.get(finding.file);
  if (perLine !== undefined) {
    const directive = perLine.get(finding.line);
    if (directive !== undefined && (directive.all || directive.codes.has(finding.code))) return true;
  }
  return false;
}
