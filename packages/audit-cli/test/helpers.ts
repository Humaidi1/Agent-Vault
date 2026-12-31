import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scanRepository } from "../src/scanner.js";
import type { Finding, Rule } from "../src/types.js";

export interface Fixture {
  root: string;
  write(relativePath: string, content: string): void;
  cleanup(): void;
}

/** Create a real temporary directory populated with fixture files. */
export function createFixture(files: Record<string, string | Buffer> = {}): Fixture {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "av-audit-"));
  const fixture: Fixture = {
    root,
    write(relativePath: string, content: string): void {
      const target = path.join(root, relativePath);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content, "utf8");
    },
    cleanup(): void {
      fs.rmSync(root, { recursive: true, force: true });
    },
  };
  for (const [relativePath, content] of Object.entries(files)) {
    const target = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
  return fixture;
}

/** Run a single rule against an in-temp fixture directory. */
export function runRule(rule: Rule, files: Record<string, string>): Finding[] {
  const fixture = createFixture(files);
  try {
    return rule.run(scanRepository(fixture.root));
  } finally {
    fixture.cleanup();
  }
}
