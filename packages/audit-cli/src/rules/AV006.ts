import { createFinding } from "../text.js";
import type { Finding, Rule, ScanContext } from "../types.js";
import { forEachMatch, isMarkupFile } from "./shared.js";

const CODE = "AV006" as const;
const TITLE = "Dead links and leftover stubs";

const PATTERNS: Array<{ pattern: RegExp; message: (match: string) => string }> = [
  {
    pattern: /\bhref\s*=\s*(?:"#"|'#'|\{\s*["']#["']\s*\})/g,
    message: () => 'Dead link href="#" — point at a real route or remove the link.',
  },
  {
    pattern: /\bhref\s*=\s*(?:""|''|\{\s*["']["']\s*\})/g,
    message: () => 'Empty href="" — point at a real route or render a button instead.',
  },
  {
    pattern: /\bhref\s*=\s*\{?\s*["'`]\s*javascript:/gi,
    message: () => "javascript: href — use an onClick handler on a button instead.",
  },
  {
    pattern: /\b(?:TODO|FIXME)\b/g,
    message: (match) => `Leftover "${match}" marker — finish the work or remove the marker.`,
  },
  {
    pattern: /<Placeholder\b/g,
    message: () => "<Placeholder> stub component — replace it with the finished UI.",
  },
  {
    pattern: /coming soon/gi,
    message: (match) => `Leftover "${match}" stub copy — ship the real state or remove the promise.`,
  },
  {
    pattern: /lorem ipsum/gi,
    message: () => "Filler copy — replace it with real seeded content.",
  },
];

function run(context: ScanContext): Finding[] {
  const findings: Finding[] = [];
  for (const file of context.files) {
    if (!isMarkupFile(file)) continue;
    for (const { pattern, message } of PATTERNS) {
      forEachMatch(file.content, pattern, (match) => {
        findings.push(
          createFinding({
            code: CODE,
            severity: "warning",
            rule: TITLE,
            file,
            content: file.content,
            index: match.index,
            message: message(match[0]),
          }),
        );
      });
    }
  }
  return findings;
}

export const av006Rule: Rule = {
  code: CODE,
  title: TITLE,
  severity: "warning",
  description:
    'Dead links (href="#", empty href, javascript: hrefs) and leftover stubs (bare TODO / FIXME markers, <Placeholder, "Coming soon", "Lorem ipsum") in source and script files.',
  remediation:
    "Replace dead links with working routes, delete placeholder copy, and finish or remove stub components. Wire every control to real client-side state.",
  run,
};
