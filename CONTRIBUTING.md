# Contributing

Small, focused pull requests are easiest to review. For anything large, open an issue first.

## Setup

```text
npm ci
npm run dev
```

You need Node.js 20 or newer. There is no `.env` file to create.

## Before you open a pull request

```text
npm run typecheck
npm run lint
npm run test
npm run audit
npm run build
```

CI runs the same commands.

## House rules

- Colors live in `src/styles/tokens.css` and nowhere else. Rule AV001 enforces this.
- Simulated behavior must be labeled as simulated in the interface.
- `SPEC.md` is locked. Record deviations in `AGENTS.md`.
- New dependencies need a clear reason.

`AGENTS.md` has the full guide for people and coding agents.

## Good first contributions

- **A new audit rule.** Add a module in `packages/audit-cli/src/rules/`, register it in `index.ts`, and write one test that triggers it and one that does not.
- **A false positive.** Send the smallest snippet that triggers it.
- **A new accent color.** Follow the token steps in `.claude/rules/design-tokens.md`.
