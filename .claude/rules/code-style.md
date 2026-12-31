# Code style rules

These rules elaborate `AGENTS.md` §2, §4, §6 and §11. `SPEC.md` is the locked contract; if anything here appears to conflict with it, follow `SPEC.md` and report the conflict without editing it.

## TypeScript

- `strict` is on and stays on. No `any`, no `@ts-ignore`, no non-null assertions to silence real checks. Prefer discriminated unions and narrow with `typeof`, `in`, or explicit guards.
- Export named symbols; default exports only for Next.js route files (`page.tsx`, `layout.tsx`) and `next.config.ts` / PostCSS / ESLint configs.
- Use `import type` for type-only imports. Keep imports grouped: React/Next, third-party, `@/` aliases, relative imports.
- Avoid unused variables/imports; ESLint treats them as failures to fix at the source (remove dead code, never disable the rule).
- Prefer `const` and immutable updates (`map`, `filter`, spread) over mutation. Do not mutate React state or seed objects.
- `crypto.randomUUID()` for runtime IDs through `src/lib/ids.ts`; `crypto.getRandomValues()` only for simulated key display; never `Math.random()` for secrets.

## React and Next.js boundaries

- Add `"use client"` only to components that need hooks, event handlers, browser APIs or Recharts (`src/components/charts/*`). Static page shells can stay Server Components.
- Never access `window`, `document`, `localStorage`, `navigator` at module scope or during render. Use effects/event handlers. Guard SSR (`typeof window === "undefined"`) inside shared helpers.
- Hydration safety: initial render uses seed state; `AppStateProvider` hydrates storage in one post-mount effect and persists only after `hydrated` is true. Do not introduce `setState` in effects without an explicit, justified reason (the provider hydration is the only sanctioned case).
- No `fetch`, no route handlers, no server actions, no cookies, no `next/font/google`, no `<script src>`, no external images.
- One `h1` per page via `PageHeader`; compose screen-specific parts under `src/components/features/<route>/`. Primitives stay prop-driven with no business logic.

## Naming and layout

- Components and files: `PascalCase.tsx` (`ProjectCard.tsx`, `NewInvoiceModal.tsx`). Hooks and helpers: `camelCase.ts` (`safe-storage.ts`, `format.ts`, `use-focus-trap.ts`).
- Route files follow Next.js conventions: `src/app/(workspace)/<route>/page.tsx`, `src/app/(auth)/login/page.tsx`, `src/app/not-found.tsx`.
- Domain types live in `src/types/`; seed data in `src/data/`; all derived arithmetic in `src/data/selectors.ts`.
- Feature components may import primitives; primitives must never import features or providers.

## Scripts and portability

- All npm scripts, Node helper scripts and docs examples must be cross-platform. Use Node APIs (`node:fs`, `node:path`, `node:crypto`, `node:child_process` with `process.execPath`) and `path.join`.
- Forbidden in scripts, docs and CI: `rm -rf`, `cp -r`, `export VAR=1`, `/tmp/` paths, `sed`/`awk` one-liners, shell globs, `&&`-chained bash-only tricks, PowerShell-only syntax in npm scripts. Use `node -e` or a dedicated `.mjs` script under `scripts/` instead.
- The Windows shell may block `npm.ps1`; document/use `npm.cmd` and `npx.cmd` in PowerShell instructions.
- Audit CLI tests run via `node --test` on compiled JS (`scripts/run-tests.mjs`), never via shell globs.

## Comments and honesty

- Every simulated integration carries a clear comment (`// Mock adapter: no network request is made.`) and matching UI copy that labels the behavior as a demo/simulation.
- Comments explain intent, invariants or spec constraints — not line-by-line narration. No placeholder markers of any kind (unfinished markers, filler copy, stub components, empty handlers).
- Never claim real compliance, uptime, integrations or AI behavior that the demo does not perform. The demo is client-side only.
- Do not add dependencies without a clear need; no UI kits, animation libraries, state libraries, date libraries or remote icon packages beyond the installed stack.

## Security defaults

- React escaping only: no HTML injection sinks, no `eval`, no `new Function`, no `javascript:` links.
- Do not persist raw secrets. Generated API keys live only in component state and disappear on reload; persisted forms are `prefix`, `last4`, `masked`.
- Escape user input in CSV exports and neutralize formula prefixes (`=`, `+`, `-`, `@`) at the start of text cells via `src/lib/csv.ts`.
- Clipboard writes go through `src/lib/clipboard.ts` and surface failures with an error toast.
- The demo app must never import a Supabase client; `db/supabase-schema.sql` is reference DDL.
