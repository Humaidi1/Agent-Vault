---
description: Scaffold a new AgentVault feature module end to end
argument-hint: <feature-name>
---

# New feature module

Use this command to add a screen-specific feature under `src/components/features/<feature>/` and wire it to typed state and audit events. Read `AGENTS.md` and the relevant `SPEC.md` section first; never edit `SPEC.md`.

## 1. Clarify the slice

- What user-facing outcome does the module deliver, and which existing route hosts it (or is it a new route)?
- Which state does it read (seed selectors in `src/data/selectors.ts`) and which mutations does it perform?
- Which audit actions from `AGENTS.md` §6 does it emit? Reuse existing actions; only add a new action name when the domain truly needs one, and update the `AGENTS.md` §6 catalog (and docs) in the same change. `AuditEvent.action` is a plain string — there is no `AuditAction` union.

## 2. Files to create or update

1. **Types** — add or extend domain types in `src/types/` (no `any`, no optional fields unless the seed truly has absent data). If the module adds persisted state, extend `WorkspaceState`.
2. **Seed and selectors** — deterministic seed in the focused `src/data/` collection modules (`projects.ts`, `billing.ts`, `approvals.ts`, `library.ts`, `operations.ts`, or a new module), aggregated by `src/data/mock-data.ts` and exposed through `src/data/seed.ts` (`createSeedWorkspace()`); fixed Jul–Dec 2026, no `Date.now()`. Aggregates go in `src/data/selectors.ts`; formatting helpers in `src/lib/format.ts`. If you add a persisted slice, also update `WorkspaceState` and the `arrayKeys` list in `isWorkspaceState()` (`src/lib/safe-storage.ts`).
3. **Provider action** — add the typed action to `AppStateProvider` (`src/providers/AppStateProvider.tsx`):
   - validate inputs and reject bad data with a user-facing error (return a result or accept a callback);
   - update state immutably (spread/map, never mutate nested objects);
   - append an `AuditEvent` with the provider's existing `makeAuditEvent({ action, category, target, summary, payload })` helper (which generates the event ID with `createId("evt")` and defaults the actor to `OWNER_ACTOR`, Maya Okafor, Owner) and `withAudit(state, event)`; payloads stay JSON-safe with no raw keys, passwords or magic-link emails;
   - let the existing persistence effect write `agentvault:v1:workspace` after hydration;
   - expose the action on `AppStateContextValue` and the provider `value` memo.
4. **Feature component** — `src/components/features/<feature>/<Feature>Screen.tsx` with `"use client"` when it uses hooks/state. Import primitives by file from `@/components/ui/<Name>` (for example `@/components/ui/Button`, `@/components/ui/Card`, `@/components/ui/DataTable`, `@/components/ui/Checkbox`) and charts from `@/components/charts/<Name>`; there is no barrel `index.ts`. Keep business arithmetic out of JSX and in selectors.
5. **Thin route** — `src/app/(workspace)/<route>/page.tsx` (or a sub-route) exports `metadata` and renders the feature screen. Do not wrap it in the shell again; `(workspace)/layout.tsx` already does. Wrap screens that call `useSearchParams()` in `<Suspense>`.
6. **Navigation** — add a sidebar/topbar entry only if the route belongs in `NAV_GROUPS` / `DESIGN_SYSTEM_ITEM` in `src/components/layout/nav.ts`. Otherwise keep it reachable from a contextual link or quick action.
7. **Design System** — only if you added or changed a reusable primitive in `src/components/ui`, add or update its section (`designSystemSnippets.ts`, `SectionsFoundation.tsx` / `SectionsRemaining.tsx`, index entry).
8. **Tests and docs** — extend selectors/tests when logic is non-trivial; update README route tables if user-facing routes change.

## 3. State boundaries

- Never read `window`, `localStorage` or `document` at module scope or during render. Use `useEffect` or event handlers.
- Never call `fetch`; this repo is fully local. If a flow is simulated (email, payment, webhook, AI call), say so in the UI and add a `// Mock adapter: no network request is made.` comment.
- Never persist raw secrets. Show generated API keys once from component state only; store `prefix`, `last4`, `masked`.
- Handle empty/filtered states with `EmptyState`, errors inline near fields, and success/failure with `useToast`.

## 4. Use primitives, not one-offs

- Buttons: `Button`, `LinkButton`, `IconButton` (label required).
- Surfaces and forms: `Card`, `CardHeader`, `Badge`, `TableWrap`/`THead`/`TBody`/`TR`/`TH`/`SortableTH`/`TD`, `DataTable`, `Progress`, `Slider`, `Toggle`, `Switch`, `Input`, `Select`, `Textarea`, `FieldShell`, `Checkbox`, `CodeCopyBox`, `Skeleton`, `EmptyState`, `Avatar`.
- Overlays: `Modal` for centered tasks, `Drawer` for side detail; both already implement focus trap, Esc/scrim close and focus restore — one overlay at a time.
- Keep className strings token-only: `bg-surface`, `text-fg`, `border-ink`, `shadow-brutal-sm`, `active:translate-x-[3px] active:translate-y-[3px] active:shadow-none`.

## 5. Verify

```text
npm run typecheck
npm run lint
npm run test
npm run audit
npm run build
```

Then exercise the flow in the browser at 390px and 1440px in light and dark themes: validation, mutation, toast, audit log entry, reload persistence, keyboard focus order, and Esc/scrim close for overlays. Confirm `SPEC.md` hash is unchanged.
