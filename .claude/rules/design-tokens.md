# Design tokens rules

`src/styles/tokens.css` is the single source of truth for color and visual tokens. `tokens/design_tokens.json`, the `@theme inline` block in `tokens.css`, and `AGENTS.md` §3 mirror it. Never write a literal color in `src/**` outside `tokens.css`; the audit CLI (AV001) enforces this.

## The four mirrors

When adding or renaming a token, update all four in the same change and consume the token somewhere real in the app:

1. **`src/styles/tokens.css`** — raw `--av-*` declaration under `:root, [data-theme="light"]`, dark override under `[data-theme="dark"]` when it changes per theme, and `[data-accent="…"]` overrides for accent candidates. Map it into Tailwind inside `@theme inline` (e.g. `--color-accent: var(--av-accent);`).
2. **`tokens/design_tokens.json`** — W3C Design Tokens mirror with light and dark values, `$type` and `$description`.
3. **`AGENTS.md` §3** — token table row with variable, light/dark values, Tailwind key and usage.
4. **App consumption** — the component, chart wrapper or utility that uses the token. A token with no consumer is reported by AV002 and must be deleted instead of kept "for later".

## Naming and mapping

| Raw variable | Theme key | Utilities |
| --- | --- | --- |
| `--av-bg` | `--color-bg` | `bg-bg`, `text-bg` |
| `--av-surface` | `--color-surface` | `bg-surface` |
| `--av-muted` | `--color-muted` | `bg-muted` |
| `--av-inverse` | `--color-inverse` | `bg-inverse` (pair with `text-bg`) |
| `--av-ink` | `--color-fg`, `--color-ink` | `text-fg`, `border-ink`, `bg-ink`, `text-ink` |
| `--av-text` | `--color-sub` | `text-sub` |
| `--av-soft` | `--color-soft` | `text-soft` |
| `--av-disabled` | `--color-disabled` | `text-disabled` (disabled controls only) |
| `--av-white` | `--color-white-0` | `bg-white-0` (print sheet under nested `data-theme="light"`) |
| `--av-ink-subtle` | `--color-ink-subtle` | `bg-ink-subtle`, `border-ink-subtle` |
| `--av-accent` | `--color-accent` | `bg-accent`, `text-accent`, `border-accent` |
| `--av-accent-ink` | `--color-accent-ink` | `text-accent-ink` |
| `--av-cyan` | `--color-cyan` | `bg-cyan`, `text-cyan`, `border-cyan` |
| `--av-coral` | `--color-coral` | `bg-coral`, `text-coral`, `border-coral` |
| `--av-emerald` | `--color-emerald` | `bg-emerald`, `text-emerald`, `border-emerald` |
| `--av-amber` | `--color-amber` | `bg-amber`, `text-amber`, `border-amber` |
| `--av-scrim` | `--color-scrim` | `bg-scrim` |
| `--av-shadow-sm/md/lg` | `--shadow-brutal-sm/md/lg` | `shadow-brutal-sm/md/lg` |
| `--av-font-display/body/mono` | `--font-display/body/mono` (+ `--font-sans`) | `font-display`, `font-body`, `font-mono` |
| `--av-border`, `--av-border-bold` | direct CSS var | `[border-width:var(--av-border)]`, `[border-width:var(--av-border-bold)]` |
| `--av-grid`, `--av-radius` | direct CSS var | grid size in `.av-grid-bg` / `.av-blueprint`; radius reset in `globals.css` |

## Theme and accent mechanics

- The `<html>` element carries `data-theme="light|dark"` and `data-accent="lime|cyan|amber"`. Defaults: `light`, `lime`.
- Persist appearance as `{ theme, accent }` under `agentvault:v1:appearance` through `src/lib/safe-storage.ts`.
- The root layout includes a tiny inline pre-paint script that reads that key in a try/catch and sets both attributes before first paint to avoid flashing. It must contain no other logic.
- `AppStateProvider` keeps the attributes in sync in an effect after hydration. `setTheme` updates state and persistence; branding save can change the accent alongside the workspace name.
- Accent fills always use `text-accent-ink` (ink `#0B0B0F`), never white text. `bg-inverse` pairs with `text-bg`. Body copy uses `text-sub` on `bg`/`surface`/`muted`; headings use `text-fg`; meta uses `text-soft`.

## Banned visual patterns

- Hardcoded hex, `rgb()/rgba()`, `hsl()/hsla()`, named colors in inline styles, default Tailwind palette utilities (`bg-white`, `text-black`, `bg-gray-*`, `text-red-*`, …) and arbitrary color values (`bg-[#…]`).
- Gradients as decoration, glassmorphism, `backdrop-filter`, blur shadows, glows, translucent soft overlays.
- Rounded corners of any size (`rounded-*` other than none). Radius token is `0px`.
- Deprecated Tailwind v3 utilities: `flex-shrink-*`, `flex-grow*`, `overflow-ellipsis`, `decoration-slice`, `decoration-clone`, `bg/text/border/placeholder-opacity-*`, standalone `transform` / `filter` classes.
- White or ink text on accent fills is wrong unless it is `text-accent-ink`; never put lime/accent small text on the light canvas.

## Press physics and shadows

- Controls that look pressable get `shadow-brutal-sm` (compact) or `shadow-brutal-md` (standard) plus `active:translate-x-[3px] active:translate-y-[3px] active:shadow-none`. Larger hero/modal surfaces use `shadow-brutal-lg`.
- Shadows are hard offsets built from `var(--av-ink)` — no blur tokens. Never transition shadow blur.

## Charts

- Recharts wrappers live in `src/components/charts/` and resolve colors at runtime from CSS variables (`getComputedStyle(document.documentElement).getPropertyValue("--av-…")`) through `useChartTokens`, or from the shared token-name map. No hex colors in chart files or data.
- Inline chart colors such as `stroke`, `fill`, `background`, `style` must reference CSS variables (`var(--av-ink)`, `var(--surface)`, …) or token-resolved values — never literals. Prefer class utilities for containers/tooltips.
- Every chart has a text alternative: `ChartFrame` provides an `sr-only` summary, a visually hidden data table and a legend. Do not remove these.
- Custom tooltips use `bg-surface`, `border-2 border-ink`, `shadow-brutal-sm`, mono numbers and ink text. No gradients or blur.

## Before shipping a token or styling change

1. `npm run typecheck`, `npm run lint`.
2. `npm run audit` — AV001 and AV002 must report zero findings.
3. Check both light and dark themes plus all three accents (`lime`, `cyan`, `amber`), especially text/background contrast near AA. Inspect `/design-system` runtime swatches and the print sheet for `/invoices`.
4. Confirm 390px and 1440px layouts have no horizontal scroll and focus rings remain visible (`outline: 3px solid var(--av-accent)` with offset).
