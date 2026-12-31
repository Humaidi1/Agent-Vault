# Figma Import Guide

`tokens/design_tokens.json` mirrors `src/styles/tokens.css` in the W3C Design Tokens Community Group (DTCG) format. Use it to recreate the AgentVault visual language as Figma Variables and Effect Styles so design files stay 1:1 with the shipped code.

**File facts**

- Format: JSON with `$type`, `$value` and `$description` on every token.
- Contents: Light and Dark color palettes (17 tokens each), `accentChoices` aliases (lime, cyan, amber), hard shadow tokens, font family stacks, dimensions and the 24px grid tile.
- No network assets: fonts are local/system stacks, colors are plain hex values (plus 8-digit alpha hex for `inkSubtle` and `scrim`), shadows are hard offsets with `0px` blur and `0px` spread.
- Source of truth: if the JSON and the running app ever disagree, `src/styles/tokens.css` wins; update both together (see `AGENTS.md` section 3).

---

## 1. Palette mapping

Each `color.light.*` and `color.dark.*` pair maps to one CSS variable. Create one Figma variable per row with two modes: **Light** and **Dark**.

| JSON path (`color.<mode>.<name>`) | CSS variable | Light | Dark | Role |
| --- | --- | --- | --- | --- |
| `bg` | `--av-bg` | `#FFFDF5` | `#0F1014` | Canvas behind the 24px grid |
| `surface` | `--av-surface` | `#FFFFFF` | `#17191F` | Cards, tables, modals, drawers |
| `muted` | `--av-muted` | `#F4F1E6` | `#20232B` | Wells, table headers, muted cards |
| `inverse` | `--av-inverse` | `#0B0B0F` | `#F7F5EA` | Inverted panels; pair with `bg` |
| `ink` | `--av-ink` | `#0B0B0F` | `#F7F5EA` | Borders, hard shadows, headings |
| `text` | `--av-text` | `#2B2B33` | `#D6D4CA` | Body copy |
| `soft` | `--av-soft` | `#57575F` | `#A3A199` | Secondary copy, metadata |
| `disabled` | `--av-disabled` | `#8C8C96` | `#6E6D67` | Disabled controls only |
| `white` | `--av-white` | `#FFFFFF` | `#F7F5EA` | Print sheet (`white-0`) |
| `inkSubtle` | `--av-ink-subtle` | `#0B0B0F2E` | `#F7F5EA38` | 18% / 22% ink for dividers and grid lines |
| `accent` | `--av-accent` | `#D4F542` | `#D4F542` | Primary highlight fill (default lime) |
| `accentInk` | `--av-accent-ink` | `#0B0B0F` | `#0B0B0F` | Text and icons on accent fills |
| `cyan` | `--av-cyan` | `#35D6F2` | `#3BDFF5` | Secondary accent, info |
| `coral` | `--av-coral` | `#FF5A5F` | `#FF6B70` | Destructive, overdue, danger |
| `emerald` | `--av-emerald` | `#22C55E` | `#3DDC84` | Success, paid, approved |
| `amber` | `--av-amber` | `#FFB81C` | `#FFC24B` | Warning, pending, stale |
| `scrim` | `--av-scrim` | `#0B0B0FB8` | `#0B0B0FB8` | Solid 72% ink overlay; no blur |

**Text-on-fill rule:** fills using `accent`, `cyan`, `coral`, `emerald` or `amber` always carry `accentInk` (`#0B0B0F`) text or icons, never white. White text is only for `inverse` panels (pair with the `bg` color) and the light print sheet.

`accentChoices` contains aliases for the three workspace accent options: `lime` and `cyan`/`amber` values are the highlight colors. In Figma, model these as a second collection named **Accent** with three modes (`Lime`, `Cyan`, `Amber`) or as component variants; keep the base `accent` variable pointed at Lime for the default library.

---

## 2. Import with Tokens Studio (fastest route)

Figma does not natively read DTCG JSON directly; the free **Tokens Studio for Figma** plugin does. This is an optional workflow — the repository itself never calls Figma or any network service.

1. Open your Figma file and run **Plugins → Tokens Studio for Figma**.
2. In the Tokens Studio settings, create a local JSON file sync (or paste into the token editor) and import `tokens/design_tokens.json` from this repository.
3. Confirm the token sets loaded: `color.light`, `color.dark`, `accentChoices`, `shadow.light`, `shadow.dark`, `fontFamily`, `dimension` and `number`.
4. Create two token sets from the color groups — for example **Light** from `color.light` and **Dark** from `color.dark` — and enable them as two themes/modes.
5. Use **Manage themes → Export themes to Figma variables** (or apply the tokens directly) to create a Figma variable collection with **Light** and **Dark** modes.
6. Set the variable collection's default mode to **Light** to match the app's default theme.
7. Publish the collection as a library if your team works across multiple files.

Plugin menu labels change between versions. If a label differs, the fallback is Section 3, which takes about ten minutes.

---

## 3. Manual Figma Variables setup (no plugins)

1. In Figma, open **Local variables → Create collection** and name it `AgentVault`.
2. Rename the default mode to **Light** and add a second mode named **Dark**.
3. Create a **Color** variable for each row in the table above. Paste the Light value into the Light column and the Dark value into the Dark column.
4. Create a second collection `AgentVault Accent` with modes `Lime`, `Cyan` and `Amber`; set the highlight values to `#D4F542`, `#35D6F2` / `#3BDFF5` and `#FFB81C` / `#FFC24B` (light / dark) and bind the main `accent` variable to it if your Figma plan supports variable aliasing across collections.
5. Add **Effect Styles** for shadows:
   - `AgentVault / shadow / sm` — drop shadow, X `3`, Y `3`, Blur `0`, Spread `0`, color = Light `ink` (`#0B0B0F`) or Dark `ink` (`#F7F5EA`).
   - `AgentVault / shadow / md` — X `5`, Y `5`, Blur `0`, Spread `0`.
   - `AgentVault / shadow / lg` — X `8`, Y `8`, Blur `0`, Spread `0`.
   - Because shadow color differs by theme, keep one Effect Style per mode or apply the shadow color with a variable-bound fill/stroke in a component library. Never add blur, spread, opacity fade or soft drop shadows.
6. Add **Number / Text Styles** from the non-color tokens in Section 4.

---

## 4. Non-color tokens

| Token | Value | Use in Figma |
| --- | --- | --- |
| `dimension.border` | `2px` | Default border/stroke on cards, controls, badges, inputs |
| `dimension.borderBold` | `3px` | Bold strokes on hero panels, modals, drawers, sidebar rail |
| `dimension.radius` | `0px` | Corner radius everywhere — square corners only |
| `dimension.focusRing` | `3px` | Focus-visible outline stroke with `2px` offset |
| `dimension.sidebar` | `256px` | Desktop sidebar width (collapsed rail uses spacing tokens, not a token here) |
| `dimension.contentMax` | `1440px` | Maximum content width |
| `dimension.drawer` | `480px` | Desktop drawer width |
| `dimension.modal` | `560px` | Modal maximum width |
| `number.grid` | `24px` | Canvas grid tile. Recreate with a 24px repeating line pattern at ~18% ink (light) or ~22% (dark) — never a decorative gradient |
| `fontFamily.display` | `Archivo Black`, `Arial Black`, `Segoe UI Black`, `Helvetica Neue`, `Arial`, sans-serif | Display headings; use the heaviest available weight (800/900), tight tracking |
| `fontFamily.body` | `Space Grotesk`, `Segoe UI`, `Helvetica Neue`, `Arial`, sans-serif | Body copy and controls |
| `fontFamily.mono` | `JetBrains Mono`, `Cascadia Code`, `SFMono-Regular`, `Consolas`, `Liberation Mono`, monospace | Metrics, IDs, timestamps, tags, status pills |

**Fonts:** none of the named fonts are downloaded by the app — they are local/system stacks. In Figma, either install Archivo Black, Space Grotesk and JetBrains Mono on your machine for matching comps or keep the Figma text styles on the listed fallbacks. Do not add a remote-font plugin dependency to the shipped app.

**Type scale reference (from the live UI):** display headings use 900 weight with tight tracking and uppercase micro-labels; mono metrics use `font-variant-numeric: tabular-nums`; page titles run 2.25–3rem on desktop and 1.875rem on mobile. Keep line heights tight on display type (0.86–0.95) and relaxed on body copy.

---

## 5. Component rules to carry into Figma components

- **Stroke:** `2px` ink on every card, control, badge, input, table wrapper, drawer, modal and menu. No borderless surfaces except plain text and chart plot areas.
- **Shadows:** hard offset only. Compact controls use `sm` (3px); cards and buttons use `md` (5px); modals, drawers and hero panels use `lg` (8px). Blur is always `0`.
- **Press state:** buttons translate by `3px, 3px` and drop their shadow to none — replicate as an `Active` variant.
- **Focus:** `3px` accent outline with `2px` offset.
- **Icons:** Lucide, `2.5` stroke width for emphasis. Icon-only controls keep a text label in the layer name and on hover tooltips.
- **Charts:** plot areas have no border; series use `accent` (lime), `cyan`, `emerald`, `amber`, `coral` and `soft` in that order; grid lines use `inkSubtle`; axis labels use `soft` in the mono stack.
- **Themes:** test every component in both **Light** and **Dark** modes before publishing. Accents are fills with ink text, never small colored text on the light canvas.
- **Print sheet:** invoices switch to the `white` token and force light values; keep a separate print frame using `#FFFFFF` sheets and ink borders if you design invoice documents.

---

## 6. Keeping Figma and code in sync

When you add or change a token in code, update all four mirrors in one change:

1. `src/styles/tokens.css` — raw `--av-*` values, `[data-theme]` overrides and `@theme inline` mapping.
2. `tokens/design_tokens.json` — the DTCG mirror this guide imports.
3. `AGENTS.md` section 3 — the token reference table.
4. A real consumer in `src/` — the audit CLI flags tokens that are declared but never used.

Then re-import the JSON or edit the Figma variable and re-run the verification commands from the README (`npm run typecheck`, `npm run lint`, `npm run audit`, `npm run build`). The audit CLI's AV001 and AV002 rules catch literal colors and unused tokens in code, not in Figma, so review the Figma modes manually after any palette edit.
