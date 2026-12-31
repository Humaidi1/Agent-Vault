import { compact, createFinding } from "../text.js";
import type { Finding, Rule, ScanContext } from "../types.js";
import { forEachMatch, isAppSource } from "./shared.js";

const CODE = "AV003" as const;
const TITLE = "Deprecated Tailwind v3 utilities / invalid class typos";

/**
 * High-confidence removed Tailwind v3 utilities. Numeric/arbitrary opacity
 * variants are covered by the same patterns; CSS property names followed by a
 * colon are excluded so real stylesheet declarations are never flagged.
 */
const DEPRECATED_PATTERNS: Array<{ pattern: RegExp; label: string; replacement: string }> = [
  { pattern: /\bflex-shrink(?:-0|-\d+)?\b(?!\s*:)/g, label: "flex-shrink", replacement: "use shrink-0" },
  { pattern: /\bflex-grow(?:-0|-\d+)?\b(?!\s*:)/g, label: "flex-grow", replacement: "use grow-0 or grow" },
  { pattern: /\boverflow-ellipsis\b/g, label: "overflow-ellipsis", replacement: "use text-ellipsis" },
  { pattern: /\bdecoration-slice\b/g, label: "decoration-slice", replacement: "use box-decoration-slice" },
  { pattern: /\bdecoration-clone\b/g, label: "decoration-clone", replacement: "use box-decoration-clone" },
  {
    pattern: /\b(?:bg|text|border|placeholder)-opacity-(?:\d+\b|\[[^\]]+\])/g,
    label: "opacity utility",
    replacement: "use the slash color modifier instead, e.g. bg-ink/20",
  },
];

/** Maintained denylist of high-confidence class typos for these token names. */
const CLASS_TYPO_DENYLIST = new Set([
  "bg-acccent",
  "text-fg-strong",
  "bg-surfce",
  "text-sofft",
  "border-inkk",
  "shadow-brutal-smx",
]);

const STANDALONE_V3_CLASSES = new Set(["transform", "filter"]);

interface ClassCandidate {
  text: string;
  index: number;
}

/** Extract class-like string values from className attributes and cn(...) calls. */
function extractClassCandidates(content: string): ClassCandidate[] {
  const candidates: ClassCandidate[] = [];
  const attributePattern =
    /className\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*`([^`]*)`\s*\}|\{\s*cn\(([\s\S]{0,600}?)\)\s*\})/g;
  forEachMatch(content, attributePattern, (match) => {
    const direct = match[1] ?? match[2] ?? match[3] ?? "";
    if (direct !== "") {
      candidates.push({ text: direct, index: match.index });
      return;
    }
    const cnBody = match[4] ?? "";
    const stringPattern = /"([^"]*)"|'([^']*)'|`([^`]*)`/g;
    forEachMatch(cnBody, stringPattern, (inner) => {
      candidates.push({ text: inner[1] ?? inner[2] ?? inner[3] ?? "", index: match.index });
    });
  });
  return candidates;
}

function run(context: ScanContext): Finding[] {
  const findings: Finding[] = [];
  for (const file of context.files) {
    if (!isAppSource(file)) continue;
    const content = file.content;

    for (const { pattern, label, replacement } of DEPRECATED_PATTERNS) {
      forEachMatch(content, pattern, (match) => {
        findings.push(
          createFinding({
            code: CODE,
            severity: "warning",
            rule: TITLE,
            file,
            content,
            index: match.index,
            message: `Deprecated Tailwind v3 utility "${match[0].trim()}" (${label}) — ${replacement}.`,
          }),
        );
      });
    }

    for (const candidate of extractClassCandidates(content)) {
      const tokens = candidate.text.split(/\s+/).filter(Boolean);
      let offset = 0;
      for (const token of tokens) {
        const tokenIndex = content.indexOf(token, candidate.index + Math.max(0, candidate.text.indexOf(token, offset)));
        const absoluteIndex = tokenIndex === -1 ? candidate.index : tokenIndex;
        offset += token.length;
        const base = token.includes(":") ? token.slice(token.lastIndexOf(":") + 1) : token;

        if (CLASS_TYPO_DENYLIST.has(base)) {
          findings.push(
            createFinding({
              code: CODE,
              severity: "warning",
              rule: TITLE,
              file,
              content,
              index: absoluteIndex,
              message: `Unknown class "${compact(token)}" — not a design-token utility; check the token spelling (for example bg-accent or text-fg).`,
            }),
          );
        }

        if (STANDALONE_V3_CLASSES.has(base)) {
          findings.push(
            createFinding({
              code: CODE,
              severity: "warning",
              rule: TITLE,
              file,
              content,
              index: absoluteIndex,
              message: `Deprecated standalone "${compact(token)}" class — Tailwind v4 applies transforms and filters with their specific utilities (translate-*, scale-*, blur-*, grayscale…).`,
            }),
          );
        }

        if (token.includes("[")) {
          const openCount = (token.match(/\[/g) ?? []).length;
          const closeCount = (token.match(/\]/g) ?? []).length;
          if (openCount !== closeCount || token.includes("[]")) {
            findings.push(
              createFinding({
                code: CODE,
                severity: "warning",
                rule: TITLE,
                file,
                content,
                index: absoluteIndex,
                message: `Malformed arbitrary value class "${compact(token)}" — brackets are unbalanced or empty.`,
              }),
            );
          }
        }
      }
    }
  }
  return findings;
}

export const av003Rule: Rule = {
  code: CODE,
  title: TITLE,
  severity: "warning",
  description: [
    "High-confidence removed Tailwind v3 utilities: flex-shrink(-0/-n), flex-grow(-0/-n), overflow-ellipsis, decoration-slice, decoration-clone, bg/text/border/placeholder-opacity-*,",
    "standalone transform/filter classes, malformed arbitrary [...] values, and a maintained typo denylist (bg-acccent, text-fg-strong, bg-surfce, text-sofft, border-inkk, shadow-brutal-smx).",
  ].join(" "),
  remediation:
    "Replace removed utilities with their Tailwind v4 equivalents (shrink-0, grow, text-ellipsis, box-decoration-*, slash-opacity modifiers), fix bracket pairs, and correct token utility typos.",
  run,
};
