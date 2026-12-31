import fs from "node:fs";
import path from "node:path";
import type { ScanContext, ScanFile } from "./types.js";

/** Directories that never contain shipped app code or config worth auditing. */
const SKIPPED_DIRECTORIES = new Set([
  "node_modules",
  ".next",
  "dist",
  "out",
  ".git",
  "coverage",
  "reports",
  ".turbo",
  "playwright-report",
  "dist-tiers",
  "qa-screenshots",
]);

/** Lock files and build caches are generated noise, not authored source. */
const SKIPPED_FILES = new Set([
  "package-lock.json",
  "npm-shrinkwrap.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  ".DS_Store",
  "Thumbs.db",
]);

const MAX_FILE_BYTES = 1_500_000;
const BINARY_SNIFF_BYTES = 8_000;

/** The auditor's own package contains the detection patterns, so it is excluded from scans. */
const SELF_PACKAGE_PATH = "packages/audit-cli";

export class ScanError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScanError";
  }
}

export interface ScanOptions {
  /**
   * Directory used as the base for relative file paths (defaults to root).
   * runAudit passes the repository root when --target points at `./src` so
   * logical paths stay `src/...` and path-scoped rules keep working.
   */
  pathBase?: string;
}

/**
 * Pick the logical path base for a scan target:
 * 1. Any target inside a `src` directory keeps paths rooted at that `src` parent.
 * 2. Otherwise the nearest ancestor with package.json or SPEC.md wins.
 * 3. Fall back to the target itself.
 */
export function determinePathBase(targetRoot: string): string {
  const resolved = path.resolve(targetRoot);
  let current = resolved;
  for (;;) {
    if (path.basename(current).toLowerCase() === "src") return path.dirname(current);
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  current = resolved;
  for (;;) {
    if (fs.existsSync(path.join(current, "package.json")) || fs.existsSync(path.join(current, "SPEC.md"))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return resolved;
}

function isSkippedDirectory(relativePath: string): boolean {
  if (relativePath === SELF_PACKAGE_PATH) return true;
  return false;
}

function isBinary(buffer: Buffer): boolean {
  const limit = Math.min(buffer.length, BINARY_SNIFF_BYTES);
  for (let index = 0; index < limit; index += 1) {
    if (buffer[index] === 0) return true;
  }
  return false;
}

function shouldSkipFile(base: string): boolean {
  if (SKIPPED_FILES.has(base)) return true;
  if (base.endsWith(".tsbuildinfo")) return true;
  if (base.endsWith(".map")) return true;
  return false;
}

/**
 * Walk a repository root deterministically with node:fs / node:path.
 * Skips dependencies, build output, VCS folders, lock files, binaries, the
 * generated reports folder and the CLI package itself.
 */
export function scanRepository(root: string, options: ScanOptions = {}): ScanContext {
  let stats: fs.Stats;
  try {
    stats = fs.statSync(root);
  } catch {
    throw new ScanError(`Scan root does not exist or cannot be read: ${root}`);
  }
  if (!stats.isDirectory()) {
    throw new ScanError(`Scan root is not a directory: ${root}`);
  }

  const resolvedRoot = path.resolve(root);
  const pathBase = options.pathBase ? path.resolve(options.pathBase) : resolvedRoot;
  const relativeRoot = path.relative(pathBase, resolvedRoot);
  const rootPrefix =
    relativeRoot === "" || relativeRoot.startsWith("..") || path.isAbsolute(relativeRoot)
      ? ""
      : relativeRoot.split(path.sep).join("/");
  const files: ScanFile[] = [];
  if (isSkippedDirectory(rootPrefix)) return { root, files };

  const walk = (absoluteDirectory: string, relativeDirectory: string): void => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(absoluteDirectory, { withFileTypes: true });
    } catch {
      throw new ScanError(`Unable to read directory: ${absoluteDirectory}`);
    }
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const relativePath = relativeDirectory === "" ? entry.name : `${relativeDirectory}/${entry.name}`;
      const absolutePath = path.join(absoluteDirectory, entry.name);
      if (entry.isDirectory()) {
        if (SKIPPED_DIRECTORIES.has(entry.name)) continue;
        if (isSkippedDirectory(relativePath)) continue;
        walk(absolutePath, relativePath);
        continue;
      }
      if (!entry.isFile()) continue;
      if (shouldSkipFile(entry.name)) continue;
      let buffer: Buffer;
      try {
        const fileStats = fs.statSync(absolutePath);
        if (fileStats.size > MAX_FILE_BYTES) continue;
        buffer = fs.readFileSync(absolutePath);
      } catch {
        throw new ScanError(`Unable to read file: ${relativePath}`);
      }
      if (isBinary(buffer)) continue;
      files.push({
        path: relativePath,
        ext: path.extname(entry.name).toLowerCase(),
        base: entry.name,
        content: buffer.toString("utf8"),
      });
    }
  };

  walk(resolvedRoot, rootPrefix);
  files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return { root: resolvedRoot, files };
}
