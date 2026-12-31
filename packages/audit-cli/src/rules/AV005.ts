import { createFinding } from "../text.js";
import type { Finding, Rule, ScanContext, ScanFile } from "../types.js";
import { forEachMatch, isMarkupFile, isTextFile } from "./shared.js";

const CODE = "AV005" as const;
const TITLE = "Leaked secrets, committed .env files, unsafe sinks";

interface SecretPattern {
  name: string;
  pattern: RegExp;
}

/**
 * Provider-shaped secret patterns. Masked placeholders (bullets, asterisks,
 * ellipsis, `${...}` expressions) never satisfy the alphanumeric body, so
 * forms such as `av_live_••••••••••••4f2a` stay clean.
 */
const SECRET_PATTERNS: SecretPattern[] = [
  { name: "AWS access key id", pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { name: "private key block", pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g },
  { name: "JWT-like service token", pattern: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g },
  { name: "Stripe-style live secret key", pattern: /\bsk_live_[A-Za-z0-9]{16,}\b/g },
  { name: "GitHub personal access token", pattern: /\bghp_[A-Za-z0-9]{20,}\b/g },
  { name: "Slack token", pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
  { name: "Google API key", pattern: /\bAIza[0-9A-Za-z_-]{20,}\b/g },
  { name: "AgentVault raw API key", pattern: /\bav_live_[A-Za-z0-9]{16,}\b/g },
];

const UNSAFE_SINK_PATTERNS: SecretPattern[] = [
  { name: "dangerouslySetInnerHTML", pattern: /\bdangerouslySetInnerHTML\b/g },
  { name: "eval(", pattern: /\beval\s*\(/g },
  { name: "new Function(", pattern: /\bnew\s+Function\s*\(/g },
];

const ENV_FILE_PATTERN = /^\.env(?:\..+)?$/;

function isCommittedEnvFile(file: ScanFile): boolean {
  if (!ENV_FILE_PATTERN.test(file.base)) return false;
  return !file.base.endsWith(".example");
}

function run(context: ScanContext): Finding[] {
  const findings: Finding[] = [];
  for (const file of context.files) {
    if (isCommittedEnvFile(file)) {
      findings.push(
        createFinding({
          code: CODE,
          severity: "critical",
          rule: TITLE,
          file,
          content: file.content,
          index: 0,
          message: `Committed environment file "${file.base}" — only .env.example patterns may be checked in. Delete the file, rotate its values and add it to .gitignore.`,
          snippetOverride: "Environment file detected (contents redacted).",
        }),
      );
    }

    if (!isTextFile(file)) continue;

    for (const { name, pattern } of SECRET_PATTERNS) {
      forEachMatch(file.content, pattern, (match) => {
        const location = match.index;
        findings.push(
          createFinding({
            code: CODE,
            severity: "critical",
            rule: TITLE,
            file,
            content: file.content,
            index: location,
            message: `Potential leaked secret (${name}) — remove it from source, rotate the credential and use masked values such as av_live_••••4f2a.`,
            snippetOverride: "[redacted secret-shaped value]",
          }),
        );
      });
    }

    if (isMarkupFile(file)) {
      for (const { name, pattern } of UNSAFE_SINK_PATTERNS) {
        forEachMatch(file.content, pattern, (match) => {
          findings.push(
            createFinding({
              code: CODE,
              severity: "critical",
              rule: TITLE,
              file,
              content: file.content,
              index: match.index,
              message: `Unsafe sink "${name}" — render data through React escaping instead; never inject HTML or evaluate strings.`,
            }),
          );
        });
      }
    }
  }
  return findings;
}

export const av005Rule: Rule = {
  code: CODE,
  title: TITLE,
  severity: "critical",
  description:
    "Provider-shaped secret patterns (AWS key ids, private key blocks, JWT-like tokens, sk_live_, ghp_, xox[baprs]-, AIza…, raw av_live_ keys with 16+ secret characters), committed .env/.env.* files (except *.example), and unsafe sinks: dangerouslySetInnerHTML, eval(, new Function(. Masked placeholders with bullets/expressions are allowed.",
  remediation:
    "Remove and rotate any real credential, keep only masked shapes (prefix + bullets + last4), commit only *.example env templates, and replace HTML/eval sinks with escaped React rendering.",
  run,
};
