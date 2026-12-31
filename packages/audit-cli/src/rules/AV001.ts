import { createFinding } from "../text.js";
import type { Finding, Rule, ScanContext } from "../types.js";
import { forEachMatch, isAppSource, TOKENS_FILE } from "./shared.js";

const CODE = "AV001" as const;
const TITLE = "Hardcoded colors outside token source";

const HEX_PATTERN = /(?<![&\w])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![\w-])/g;
const FUNCTION_LITERAL_PATTERN = /\b(?:rgba?|hsla?)\(\s*[\d.]/g;
const INLINE_STYLE_COLOR_PATTERN =
  /\b(?:color|background|backgroundColor|borderColor|outlineColor|fill|stroke|boxShadow|textShadow|caretColor|accentColor)\s*:\s*["'`](?!var\(|currentColor|inherit|transparent|initial|unset|revert|none\b)([a-zA-Z]+)["'`]/g;

const UTILITY_PREFIXES = [
  "bg",
  "text",
  "border",
  "ring",
  "outline",
  "fill",
  "stroke",
  "divide",
  "from",
  "via",
  "to",
  "placeholder",
  "decoration",
  "shadow",
  "accent",
  "caret",
].join("|");

const BARE_DEFAULT_UTILITIES = new RegExp(
  `(?<![A-Za-z0-9_-])(?:[a-z-]+:)*(?:${UTILITY_PREFIXES})-(?:white|black)(?![A-Za-z0-9_-])`,
  "g",
);

const SHADED_DEFAULT_UTILITIES = new RegExp(
  `(?<![A-Za-z0-9_-])(?:[a-z-]+:)*(?:${UTILITY_PREFIXES})-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\\d{2,3}(?![A-Za-z0-9_-])`,
  "g",
);

function run(context: ScanContext): Finding[] {
  const findings: Finding[] = [];
  const tokenPath = context.tokensPath ?? TOKENS_FILE;
  for (const file of context.files) {
    if (!isAppSource(file) || file.path === tokenPath) continue;
    const content = file.content;

    forEachMatch(content, HEX_PATTERN, (match) => {
      findings.push(
        createFinding({
          code: CODE,
          severity: "critical",
          rule: TITLE,
          file,
          content,
          index: match.index,
          message: `Hardcoded hex color "${match[0]}" — use a design token utility or CSS variable instead.`,
        }),
      );
    });

    forEachMatch(content, FUNCTION_LITERAL_PATTERN, (match) => {
      findings.push(
        createFinding({
          code: CODE,
          severity: "critical",
          rule: TITLE,
          file,
          content,
          index: match.index,
          message: `Hardcoded color function "${match[0].trim()}" — use a design token utility or CSS variable instead.`,
        }),
      );
    });

    forEachMatch(content, INLINE_STYLE_COLOR_PATTERN, (match) => {
      findings.push(
        createFinding({
          code: CODE,
          severity: "critical",
          rule: TITLE,
          file,
          content,
          index: match.index,
          message: `Inline style color literal "${match[1] ?? ""}" — use a token class or var(--av-*) instead.`,
        }),
      );
    });

    forEachMatch(content, BARE_DEFAULT_UTILITIES, (match) => {
      findings.push(
        createFinding({
          code: CODE,
          severity: "critical",
          rule: TITLE,
          file,
          content,
          index: match.index,
          message: `Default Tailwind palette utility "${match[0].trim()}" — use a semantic token utility such as bg-surface or text-fg.`,
        }),
      );
    });

    forEachMatch(content, SHADED_DEFAULT_UTILITIES, (match) => {
      findings.push(
        createFinding({
          code: CODE,
          severity: "critical",
          rule: TITLE,
          file,
          content,
          index: match.index,
          message: `Default Tailwind palette utility "${match[0].trim()}" — use a semantic token utility such as bg-surface or text-fg.`,
        }),
      );
    });
  }
  return findings;
}

export const av001Rule: Rule = {
  code: CODE,
  title: TITLE,
  severity: "critical",
  description:
    "Hex, rgb()/rgba() and hsl()/hsla() color literals, inline style color literals and default Tailwind palette utilities in src/** outside src/styles/tokens.css.",
  remediation:
    "Delete the literal and use a token utility (bg-surface, text-fg, border-ink, bg-accent…) or var(--av-*). Declare new colors only in src/styles/tokens.css and its three mirrors.",
  run,
};
