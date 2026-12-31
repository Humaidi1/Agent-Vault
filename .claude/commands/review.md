---
description: Full verification and SPEC-compliance review before finishing any AgentVault task
---

# Review before finishing

Run this checklist from the repository root before you report a task complete. On Windows PowerShell use `npm.cmd` / `npx.cmd` when `npm.ps1` is blocked.

## 1. Automated gates

Run in order and fix failures at the source — never suppress rule findings:

```text
npm run typecheck
npm run lint
npm run test
npm run audit
npm run build
```

- `npm run audit` must exit `0` with **zero critical** findings. Warnings should also be resolved; never use `agentvault.audit.json` or `// audit-ignore` to silence real findings — only for confirmed false positives or generated files.
- `npm run test` builds the audit CLI and runs `node --test` through `scripts/run-tests.mjs`.
- `npm run build` must complete without type or lint errors.
- Confirm no `console.log` noise, `any` types, unused imports/variables or empty handlers were introduced.

## 2. Locked contract check

- `SPEC.md` must be byte-for-byte unchanged. Verify the SHA-256 on Windows:

```powershell
(Get-FileHash -LiteralPath .\SPEC.md -Algorithm SHA256).Hash
```

Expected: `FBE72089E43B7BD2EA801E03DB26801F6BB92430CC1D55195CC4EF54AA160CCC`.

On macOS/Linux use `sha256sum SPEC.md`. If the hash differs, restore `SPEC.md` from the original and never edit it to match the code — change the code instead.

## 3. Spec compliance walk-through

Check each area touched by the change against `SPEC.md`:

- **Tokens:** only `src/styles/tokens.css` declares colors; `@theme inline`, `tokens/design_tokens.json` and `AGENTS.md` §3 mirror the same names; every declared token is consumed in app code; accent fills use ink text; no banned visual patterns.
- **State and audit:** each new mutation validates input, updates state immutably through an `AppStateProvider` action, appends an `AuditEvent` with a plain JSON-safe payload, persists through `src/lib/safe-storage.ts` only after hydration, and shows toast feedback. Raw keys/emails are never persisted or placed in audit payloads.
- **Simulation honesty:** any magic link, invite, payment, webhook test or usage number is visibly labeled as simulated; code carries a `Mock adapter` comment where relevant. No `fetch`, route handlers, cookies, external fonts or network assets.
- **Accessibility:** heading order (single `h1`), labelled inputs with linked errors, keyboard path for every control, focus trap and restore for dialogs/drawers, `aria-current` on active nav, labelled icon-only buttons, chart text alternatives, live-region toasts.
- **Responsive:** verify 390px, 768px, 1024px and 1440px; no horizontal body scroll; tables scroll inside bordered wrappers; charts shrink readably; mobile drawer traps focus.
- **Copy and honesty:** empty/filtered states are meaningful; no placeholder markers, dead links (`href="#"`), truncated code or promises of unimplemented features.

## 4. Design System and docs sync

- New or changed primitives: is the specimen and TSX snippet on `/design-system` updated and copyable?
- New tokens: are all four mirrors updated and the token consumed?
- New audit rule or flag: are the module, tests, README and CLI `--help` text updated?
- Agent Pack files (`CLAUDE.md`, `OPENCODE.md`, `.cursor/rules/agentvault.mdc`, `.claude/**`) must match `AGENTS.md`; `.claude/settings.json` must remain valid JSON.

## 5. Report

Use the `audit-ui` skill for any finding the CLI reports. Output the review in this shape:

```markdown
## Review — <task>

### Verification
| Command | Result |
| --- | --- |
| npm run typecheck | pass / fail (first error at file:line) |
| npm run lint | pass / fail (warning or error counts) |
| npm run test | N tests pass / fail |
| npm run audit | exit code, critical / warning counts, score |
| npm run build | pass / fail |

### Findings by severity
#### Critical
- `path/file.tsx:42` — <what is wrong and why it matters>. Fix: <specific change>.
#### High / Medium / Low
- … (omit a severity section only when it has no findings)

### Spec compliance
- Tokens / state & audit / simulation honesty / accessibility / responsive / docs sync: one line each, noting any deviations from `SPEC.md` (the spec itself stays untouched).

### Manual checks
- Browsers/sizes/themes exercised, or explicitly note which manual checks were not performed.

### SPEC.md
- SHA-256: `FBE72089E43B7BD2EA801E03DB26801F6BB92430CC1D55195CC4EF54AA160CCC` (unchanged).
```
