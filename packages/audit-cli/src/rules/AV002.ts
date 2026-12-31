import { createFinding, escapeRegExp, lineColumnAt, maskComments } from "../text.js";
import type { Finding, Rule, ScanContext, ScanFile } from "../types.js";
import { isAppSource, TOKENS_FILE } from "./shared.js";

const CODE = "AV002" as const;
const TITLE = "Unused semantic design tokens";

const DECLARATION_PATTERN = /(--av-[a-z0-9-]+)\s*:/g;
const THEME_MAPPING_PATTERN = /--([a-z0-9-]+)\s*:\s*var\((--av-[a-z0-9-]+)\)/g;

const COLOR_UTILITY_PREFIXES = [
  "bg",
  "text",
  "border",
  "ring",
  "outline",
  "fill",
  "stroke",
  "divide",
  "placeholder",
  "decoration",
  "from",
  "via",
  "to",
  "accent",
  "caret",
  "shadow",
].join("|");

interface TokenDeclaration {
  token: string;
  index: number;
}

interface ParsedTokens {
  declarations: TokenDeclaration[];
  themeMap: Map<string, string[]>;
}

function extractThemeBlock(cleaned: string): string {
  const start = cleaned.indexOf("@theme");
  if (start === -1) return "";
  const open = cleaned.indexOf("{", start);
  if (open === -1) return "";
  let depth = 0;
  for (let index = open; index < cleaned.length; index += 1) {
    const char = cleaned[index];
    if (char === "{") depth += 1;
    if (char === "}") {
      depth -= 1;
      if (depth === 0) return cleaned.slice(open + 1, index);
    }
  }
  return cleaned.slice(open + 1);
}

/**
 * Parse `src/styles/tokens.css`:
 * - every `--av-*` custom property declaration (all themes), excluding lines marked `/* @internal *\/`
 * - `@theme inline` mappings of theme keys to raw tokens
 */
export function parseTokens(content: string): ParsedTokens {
  const cleaned = maskComments(content);
  const originalLines = content.split("\n");
  const declarations: TokenDeclaration[] = [];
  const seen = new Set<string>();

  DECLARATION_PATTERN.lastIndex = 0;
  let match = DECLARATION_PATTERN.exec(cleaned);
  while (match !== null) {
    const token = match[1] ?? "";
    const { line } = lineColumnAt(cleaned, match.index);
    const originalLine = originalLines[line - 1] ?? "";
    const internal = originalLine.includes("@internal");
    if (!internal && token !== "" && !seen.has(token)) {
      seen.add(token);
      declarations.push({ token, index: match.index });
    }
    match = DECLARATION_PATTERN.exec(cleaned);
  }

  const themeMap = new Map<string, string[]>();
  const themeBlock = extractThemeBlock(cleaned);
  THEME_MAPPING_PATTERN.lastIndex = 0;
  let themeMatch = THEME_MAPPING_PATTERN.exec(themeBlock);
  while (themeMatch !== null) {
    const key = themeMatch[1] ?? "";
    const token = themeMatch[2] ?? "";
    const existing = themeMap.get(token) ?? [];
    if (key !== "") existing.push(key);
    themeMap.set(token, existing);
    themeMatch = THEME_MAPPING_PATTERN.exec(themeBlock);
  }

  return { declarations, themeMap };
}

function utilityMatchesToken(corpus: string, token: string, themeKeys: string[]): boolean {
  if (new RegExp(`${escapeRegExp(token)}(?![a-z0-9-])`).test(corpus)) return true;

  for (const key of themeKeys) {
    if (key.startsWith("color-")) {
      const rest = escapeRegExp(key.slice("color-".length));
      const pattern = new RegExp(
        `(?<![A-Za-z0-9_-])(?:[a-z-]+:)*(?:${COLOR_UTILITY_PREFIXES})-${rest}(?![A-Za-z0-9_-])`,
      );
      if (pattern.test(corpus)) return true;
    } else if (key.startsWith("shadow-")) {
      const rest = escapeRegExp(key.slice("shadow-".length));
      const pattern = new RegExp(`(?<![A-Za-z0-9_-])(?:[a-z-]+:)*shadow-${rest}(?![A-Za-z0-9_-])`);
      if (pattern.test(corpus)) return true;
    } else if (key.startsWith("font-")) {
      const rest = escapeRegExp(key.slice("font-".length));
      const pattern = new RegExp(`(?<![A-Za-z0-9_-])(?:[a-z-]+:)*font-${rest}(?![A-Za-z0-9_-])`);
      if (pattern.test(corpus)) return true;
    } else {
      const pattern = new RegExp(`--${escapeRegExp(key)}(?![a-z0-9-])`);
      if (pattern.test(corpus)) return true;
    }
  }
  return false;
}

function run(context: ScanContext): Finding[] {
  const tokensPath = context.tokensPath ?? TOKENS_FILE;
  const tokensFile = context.files.find((file) => file.path === tokensPath);
  if (!tokensFile) return [];

  const { declarations, themeMap } = parseTokens(tokensFile.content);
  if (declarations.length === 0) return [];

  const corpus = context.files
    .filter((file: ScanFile) => file.path !== tokensFile.path && isAppSource(file))
    .map((file) => maskComments(file.content))
    .join("\n");

  const findings: Finding[] = [];
  for (const declaration of declarations) {
    const themeKeys = themeMap.get(declaration.token) ?? [];
    if (utilityMatchesToken(corpus, declaration.token, themeKeys)) continue;
    findings.push(
      createFinding({
        code: CODE,
        severity: "warning",
        rule: TITLE,
        file: tokensFile,
        content: tokensFile.content,
        index: declaration.index,
        message: `Token ${declaration.token} is declared but never consumed outside tokens.css. Consume it in the app, remove it from all mirrors, or mark the declaration with /* @internal */.`,
      }),
    );
  }
  return findings;
}

export const av002Rule: Rule = {
  code: CODE,
  title: TITLE,
  severity: "warning",
  description:
    "Declarations in src/styles/tokens.css (plus @theme inline mappings) that are never referenced by app source. Tokens used only inside tokens.css count as unused; declarations marked /* @internal */ are excluded.",
  remediation:
    "Use the token through a mapped Tailwind utility (bg-accent, text-fg, shadow-brutal-md, font-display…) or var(--av-*), or delete it from tokens.css, tokens/design_tokens.json, AGENTS.md and the app.",
  run,
};
