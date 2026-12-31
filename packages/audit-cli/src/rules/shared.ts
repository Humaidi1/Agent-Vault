import type { ScanFile } from "../types.js";

export const APP_SOURCE_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".css", ".scss"]);
export const JSX_EXTENSIONS = new Set([".tsx", ".jsx"]);
export const CODE_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);
/**
 * Script/style files scanned by the markup rules (AV005 sinks, AV006 stubs).
 * Generated report HTML is deliberately not scanned: the report embeds rule
 * descriptions that name these patterns, and app source is TS/JS/CSS anyway.
 */
export const MARKUP_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css", ".scss"]);
export const TEXT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".css",
  ".scss",
  ".html",
  ".md",
  ".mdx",
  ".txt",
  ".sql",
  ".yml",
  ".yaml",
]);

export const TOKENS_FILE = "src/styles/tokens.css";

/**
 * Top-level folders treated as app source. Next.js projects may keep `app/`,
 * `components/` and friends at the repository root instead of under `src/`;
 * matching only `src/` would report a false PASS for them.
 */
export const APP_SOURCE_ROOTS = new Set(["src", "app", "pages", "components", "features", "lib", "ui", "styles"]);

function isInAppSourceRoot(file: ScanFile): boolean {
  const separator = file.path.indexOf("/");
  return separator > 0 && APP_SOURCE_ROOTS.has(file.path.slice(0, separator));
}

export function isAppSource(file: ScanFile): boolean {
  return isInAppSourceRoot(file) && APP_SOURCE_EXTENSIONS.has(file.ext);
}

export function isJsxFile(file: ScanFile): boolean {
  return isInAppSourceRoot(file) && JSX_EXTENSIONS.has(file.ext);
}

export function isMarkupFile(file: ScanFile): boolean {
  return MARKUP_EXTENSIONS.has(file.ext);
}

export function isTextFile(file: ScanFile): boolean {
  return TEXT_EXTENSIONS.has(file.ext) || file.ext === "";
}

/** Collect every regex match index so findings keep file order. */
export function forEachMatch(content: string, pattern: RegExp, callback: (match: RegExpExecArray) => void): void {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  const regex = new RegExp(pattern.source, flags);
  let match = regex.exec(content);
  while (match !== null) {
    callback(match);
    if (match[0].length === 0) regex.lastIndex += 1;
    match = regex.exec(content);
  }
}
