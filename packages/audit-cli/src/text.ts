import type { Finding, RuleCode, ScanFile, Severity } from "./types.js";

/** Escape a string for use inside a RegExp. */
export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface LineColumn {
  line: number;
  column: number;
}

/** Convert a zero-based string index into 1-based line and column numbers. */
export function lineColumnAt(content: string, index: number): LineColumn {
  const safeIndex = Math.max(0, Math.min(index, content.length));
  let line = 1;
  let lastNewline = -1;
  for (let cursor = 0; cursor < safeIndex; cursor += 1) {
    if (content.charCodeAt(cursor) === 10) {
      line += 1;
      lastNewline = cursor;
    }
  }
  return { line, column: safeIndex - lastNewline };
}

/** Return the 1-based line text without its line terminator. */
export function lineTextAt(content: string, line: number): string {
  const lines = content.split("\n");
  const raw = lines[line - 1] ?? "";
  return raw.endsWith("\r") ? raw.slice(0, -1) : raw;
}

function truncateSnippet(value: string, max = 180): string {
  const trimmed = value.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max - 1)}…` : trimmed;
}

export function createFinding(options: {
  code: RuleCode;
  severity: Severity;
  rule: string;
  file: ScanFile;
  content: string;
  index: number;
  message: string;
  snippetOverride?: string;
}): Finding {
  const { line, column } = lineColumnAt(options.content, options.index);
  const snippet = options.snippetOverride ?? truncateSnippet(lineTextAt(options.content, line));
  return {
    code: options.code,
    severity: options.severity,
    rule: options.rule,
    file: options.file.path,
    line,
    column,
    message: options.message,
    snippet,
  };
}

/**
 * Mask `/* ... *\/` and `// ...` comments with spaces while preserving every
 * newline and string length so line/column indexes stay valid.
 */
export function maskComments(content: string): string {
  const chars = content.split("");
  let index = 0;
  let quote: string | null = null;
  while (index < chars.length) {
    const char = chars[index] ?? "";
    const next = chars[index + 1] ?? "";
    if (quote) {
      if (char === "\\") {
        index += 2;
        continue;
      }
      if (char === quote) quote = null;
      index += 1;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      quote = char;
      index += 1;
      continue;
    }
    if (char === "/" && next === "*") {
      chars[index] = " ";
      chars[index + 1] = " ";
      index += 2;
      while (index < chars.length) {
        const inner = chars[index] ?? "";
        const innerNext = chars[index + 1] ?? "";
        if (inner === "*" && innerNext === "/") {
          chars[index] = " ";
          chars[index + 1] = " ";
          index += 2;
          break;
        }
        if (inner !== "\n" && inner !== "\r") chars[index] = " ";
        index += 1;
      }
      continue;
    }
    if (char === "/" && next === "/") {
      while (index < chars.length && chars[index] !== "\n") {
        chars[index] = " ";
        index += 1;
      }
      continue;
    }
    index += 1;
  }
  return chars.join("");
}

/** Collapse whitespace for short display snippets of inline code. */
export function compact(value: string, max = 120): string {
  const collapsed = value.replace(/\s+/g, " ").trim();
  return collapsed.length > max ? `${collapsed.slice(0, max - 1)}…` : collapsed;
}
