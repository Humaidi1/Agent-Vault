<div align="center">

# AgentVault

**An open-source client portal for AI agencies.**
Projects, approvals, token usage and invoices in one loud Neo-Brutalist workspace.

[![CI](https://github.com/Humaidi1/Agent-Vault/actions/workflows/agentvault-audit.yml/badge.svg)](https://github.com/Humaidi1/Agent-Vault/actions/workflows/agentvault-audit.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-D4F542?labelColor=0B0B0F)](LICENSE)
![Next.js 16](https://img.shields.io/badge/Next.js-16-0B0B0F)
![React 19](https://img.shields.io/badge/React-19-35D6F2?labelColor=0B0B0F)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind-4-FFB81C?labelColor=0B0B0F)

### [Try the live demo](https://agent-vault-flax.vercel.app)

No sign-up. Your changes stay in your browser.

[Quick start](#quick-start) · [Screens](#screens) · [Audit CLI](#audit-cli-and-github-action) · [Agent pack](#agent-pack) · [Database](#supabase-schema)

[![Approving an artifact, searching with the command palette and switching to dark mode](docs/demo.gif)](https://agent-vault-flax.vercel.app)

</div>

## What you get

| | | Use it on its own? |
| --- | --- | --- |
| **Client portal** | 13 screens on seeded data, light and dark themes, three accents | Yes, clone and run |
| **UI kit** | Buttons, tables, drawers, charts and more, with a live reference at `/design-system` | Copy `src/components/ui` and `src/styles/tokens.css` |
| **Audit CLI and GitHub Action** | Six static checks for React and Tailwind code, no API keys | Yes, on any repo |
| **Agent pack** | Instructions, skills and commands for Claude Code, Cursor and OpenCode | Adapt it to your project |
| **Supabase schema** | 15 multi-tenant tables with row-level security on every one | Yes, it is one SQL file |

**The portal is a front-end demo.** Sign-in, payments, email and webhooks are simulated and labeled that way in the interface. Your edits stay in your browser. See [Going to production](#going-to-production).

## Quick start

You need Node.js 20 or newer.

```text
git clone https://github.com/Humaidi1/Agent-Vault.git
cd Agent-Vault
npm ci
npm run dev
```

Open <http://localhost:3000>. There are no keys to add and no `.env` file to create.

Or put your own copy online:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FHumaidi1%2FAgent-Vault)

## Screens

| Approvals | Usage |
| --- | --- |
| ![Approval queue with artifact preview](docs/screenshots/approvals.png) | ![Token usage in dark mode with the cyan accent](docs/screenshots/usage.png) |
| **Projects** | **Invoices** |
| ![Project board](docs/screenshots/projects.png) | ![Invoice ledger](docs/screenshots/invoices.png) |
| **Overview, dark** | **Design system** |
| ![Overview in dark mode](docs/screenshots/overview-dark.png) | ![Design system reference with the amber accent](docs/screenshots/design-system.png) |

<details>
<summary>All routes</summary>

| Route | What it does |
| --- | --- |
| `/` | Revenue, token spend, margin and pending approvals |
| `/projects` | Board and table views, filters, deliverable drawer |
| `/usage` | Cost by model, cache ratio, quota meter, CSV export |
| `/invoices` | Create, send, record payment, print sheet |
| `/approvals` | Artifact preview, threaded comments, approve or request changes |
| `/team` | Members, roles, scoped API keys shown once |
| `/vault` | Searchable prompt and asset library |
| `/audit-log` | Activity timeline and webhook payload inspector |
| `/integrations` | Mock adapters with test payloads |
| `/settings` | Branding, theme, plan, workspace reset |
| `/design-system` | Live components with copyable code |
| `/login`, `/signup` | Simulated auth screens |

Press Ctrl+K or Cmd+K anywhere in the workspace for the command palette.

</details>

## Audit CLI and GitHub Action

Coding agents ship small mistakes fast: a stray hex color, an icon button with no label, a key pasted into source. This catches them before review.

| Rule | Level | Finds |
| --- | --- | --- |
| `AV001` | critical | Hardcoded colors and default Tailwind palette classes outside your token file |
| `AV002` | warning | Design tokens nobody uses |
| `AV003` | warning | Tailwind v3 classes that v4 removed, and class typos |
| `AV004` | critical | Images without `alt`, icon-only buttons and links without a label |
| `AV005` | critical | Leaked secrets, committed `.env` files, unsafe sinks such as `eval` |
| `AV006` | warning | Dead links and leftover stubs |

### Add it to any repo

Findings appear on the exact line in the pull request.

```yaml
# .github/workflows/audit.yml
name: UI audit
on: [pull_request]
permissions:
  contents: read
jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: Humaidi1/Agent-Vault@v1.1.0
        with:
          rules: AV003,AV004,AV005,AV006
```

Start with those four rules. `AV001` and `AV002` assume a token-based design system, so turn them on when you have one and pass your file through `tokens`. The action is also [on the GitHub Marketplace](https://github.com/marketplace/actions/agentvault-audit).

### Run it locally

```text
npm run audit:build
node packages/audit-cli/dist/cli.js --target ../my-app --rules AV004,AV005 --format terminal
node packages/audit-cli/dist/cli.js --target ../my-app --format html --out report.html
```

`--format` takes `terminal`, `json`, `html` or `github`. The exit code is `0` for a pass, `1` for critical findings and `2` for a usage error. Add `--strict` to fail on warnings too. To silence a confirmed false positive, put `// audit-ignore AV001` on the line or add an `agentvault.audit.json` file.

The CLI reads source under `src/`, or under root-level folders such as `app/`, `pages/` and `components/`.

## Agent pack

Open the repo in your coding agent and it already knows the rules.

| Tool | Reads |
| --- | --- |
| Claude Code | `CLAUDE.md` and `.claude/` (skills, commands, rules, a security reviewer) |
| Cursor | `.cursor/rules/agentvault.mdc` |
| OpenCode | `OPENCODE.md` |
| Anything else | `AGENTS.md` |

Three skills are included: `brutalist-page` adds a route, `audit-ui` runs the CLI and repairs what it finds, and `add-supabase-table` adds a tenant-safe table.

## Supabase schema

[`db/supabase-schema.sql`](db/supabase-schema.sql) covers workspaces, members, clients, projects, usage, invoices, approvals, keys and audit events.

- Every tenant row carries a `workspace_id`, and composite foreign keys stop a row from pointing at another tenant.
- Client users see only their own organization.
- API keys are stored as SHA-256 hashes. The audit log is append-only for tenants.

The demo does not connect to it. Test the policies against your own setup before you launch.

## Going to production

1. Run the schema in a fresh Supabase project.
2. Replace the mock actions in `src/providers/AppStateProvider.tsx` with your own server calls.
3. Add real authentication. The login screens check nothing today.
4. Keep service-role keys on the server.
5. Replace the sample agency, clients and invoices in `src/data/`.

To rebrand, edit `src/styles/tokens.css`. Every color in the app comes from that file. Figma users can follow [FIGMA_IMPORT.md](FIGMA_IMPORT.md).

## Project layout

```text
src/app/              routes
src/components/       ui, charts, layout and one folder per feature
src/data/             seeded workspace and selectors
src/styles/tokens.css every color, shadow and font
packages/audit-cli/   the auditor and its tests
action.yml            the auditor as a GitHub Action
db/                   Supabase schema
.claude/  .cursor/    agent pack
SPEC.md               original product spec, kept for reference
```

`SPEC.md` still describes paid tiers from an earlier plan. They are retired. Everything here is under the MIT license.

## Contributing

Bug reports, new audit rules and false-positive reports are all welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). For vulnerabilities, see [SECURITY.md](SECURITY.md). Changes are listed in [CHANGELOG.md](CHANGELOG.md).

Issues labeled [`good first issue`](https://github.com/Humaidi1/Agent-Vault/labels/good%20first%20issue) are a good place to begin. If AgentVault saves you time, a star helps other people find it.

## License

[MIT](LICENSE) © 2026 Abul Fazal Humaidi
