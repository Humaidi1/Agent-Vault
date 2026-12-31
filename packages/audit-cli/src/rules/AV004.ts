import { createFinding } from "../text.js";
import type { Finding, Rule, ScanContext } from "../types.js";
import { forEachMatch, isJsxFile } from "./shared.js";

const CODE = "AV004" as const;
const TITLE = "Missing image alt / unlabeled icon-only controls";

interface TagSlice {
  end: number;
  text: string;
  selfClosing: boolean;
}

/**
 * Read a JSX opening tag starting at `<`, respecting quoted strings and
 * `{...}` attribute expressions that may themselves contain `>`.
 */
function readJsxOpeningTag(content: string, start: number): TagSlice | null {
  let index = start + 1;
  let braceDepth = 0;
  let quote: string | null = null;
  while (index < content.length) {
    const char = content[index] ?? "";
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
    if (char === "{") {
      braceDepth += 1;
      index += 1;
      continue;
    }
    if (char === "}") {
      braceDepth = Math.max(0, braceDepth - 1);
      index += 1;
      continue;
    }
    if (char === ">" && braceDepth === 0) {
      const text = content.slice(start, index + 1);
      return { end: index + 1, text, selfClosing: /\/\s*>$/.test(text) };
    }
    index += 1;
  }
  return null;
}

function hasAccessibleNameAttribute(openingTag: string): boolean {
  return /\b(?:aria-label|aria-labelledby|title)\s*=/.test(openingTag);
}

/** Extract text a screen reader could announce from JSX children. */
function visibleTextOf(children: string): string {
  const withoutComments = children.replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, " ");
  let text = "";
  let index = 0;
  while (index < withoutComments.length) {
    const char = withoutComments[index] ?? "";
    if (char === "{") {
      let depth = 1;
      let cursor = index + 1;
      let quote: string | null = null;
      while (cursor < withoutComments.length && depth > 0) {
        const inner = withoutComments[cursor] ?? "";
        if (quote) {
          if (inner === "\\") {
            cursor += 2;
            continue;
          }
          if (inner === quote) quote = null;
          cursor += 1;
          continue;
        }
        if (inner === '"' || inner === "'" || inner === "`") {
          quote = inner;
          cursor += 1;
          continue;
        }
        if (inner === "{") depth += 1;
        if (inner === "}") depth -= 1;
        cursor += 1;
      }
      const expression = withoutComments.slice(index + 1, Math.max(index + 1, cursor - 1));
      const stringPattern = /"([^"]*)"|'([^']*)'|`([^`]*)`/g;
      let literalText = "";
      forEachMatch(expression, stringPattern, (match) => {
        literalText += ` ${match[1] ?? match[2] ?? match[3] ?? ""}`;
      });
      if (/[A-Za-z0-9]/.test(literalText)) {
        text += ` ${literalText}`;
      } else if (!/<[A-Za-z]/.test(expression)) {
        // Bare expressions such as {entry.label}, {count} or {linkLabel} render text we cannot resolve statically.
        text += " x ";
      }
      index = cursor;
      continue;
    }
    if (char === "<") {
      const tag = readJsxOpeningTag(withoutComments, index);
      if (tag) {
        index = tag.end;
        continue;
      }
    }
    text += char;
    index += 1;
  }
  return text.replace(/\s+/g, " ").trim();
}

function run(context: ScanContext): Finding[] {
  const findings: Finding[] = [];
  for (const file of context.files) {
    if (!isJsxFile(file)) continue;
    const content = file.content;

    forEachMatch(content, /<(?:img|Image)\b/g, (match) => {
      const tag = readJsxOpeningTag(content, match.index);
      if (!tag) return;
      if (/\balt\s*=/.test(tag.text)) return;
      findings.push(
        createFinding({
          code: CODE,
          severity: "critical",
          rule: TITLE,
          file,
          content,
          index: match.index,
          message: `<${match[0].slice(1)}> is missing an alt attribute — add alt text or alt="" when decorative.`,
        }),
      );
    });

    forEachMatch(content, /<(button|a|Link)\b/g, (match) => {
      const tagName = match[1] ?? "";
      const tag = readJsxOpeningTag(content, match.index);
      if (!tag) return;
      if (hasAccessibleNameAttribute(tag.text) || tag.selfClosing) return;
      const closingTag = `</${tagName}>`;
      const closeIndex = content.indexOf(closingTag, tag.end);
      if (closeIndex === -1) return;
      const children = content.slice(tag.end, closeIndex);
      if (!/<[A-Za-z>]/.test(children)) return;
      const visibleText = visibleTextOf(children);
      if (/[A-Za-z0-9]/.test(visibleText)) return;
      findings.push(
        createFinding({
          code: CODE,
          severity: "critical",
          rule: TITLE,
          file,
          content,
          index: match.index,
          message: `Icon-only <${tagName}> has no accessible name — add aria-label, aria-labelledby or title (and hide the icon with aria-hidden="true").`,
        }),
      );
    });
  }
  return findings;
}

export const av004Rule: Rule = {
  code: CODE,
  title: TITLE,
  severity: "critical",
  description:
    "JSX <img> and <Image> tags without an alt attribute; <button>, <a> and <Link> elements whose only children are icons/SVGs and which lack aria-label, aria-labelledby or title.",
  remediation:
    "Add meaningful alt text (or alt=\"\" for decorative images) and give every icon-only control an aria-label / aria-labelledby / title. Prefer the IconButton primitive, whose label prop is required.",
  run,
};
