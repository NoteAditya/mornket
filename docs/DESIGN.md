# PhyAI Wire — design notes

## Concept: "Field Instrument"
PhyAI Wire reads like a measuring instrument laid on a broadsheet: warm newsprint paper, dense ink
typography, and dark "scope" panels where the live readings sit. It should feel like a
signal desk, not a SaaS dashboard: no gradients-on-cards, no glassmorphism, no stock icons.

## Tokens
| Token | Value | Use |
|---|---|---|
| `--paper` | `#f3f0e8` | page ground |
| `--ink` | `#151410` | text, rules |
| `--pai` | `#2f43e6` cobalt | Physical AI vertical |
| `--rob` | `#e2541c` signal orange | Robotics vertical |
| `--hw` | `#13805a` PCB green | Hardware vertical |
| `--scope` | `#121310` | dark instrument panels (Brief, TAM flow) |
| `--amber` | `#ffb547` | readings inside scope panels |

Type: **Newsreader** (serif headlines and figures), **IBM Plex Sans** (UI/body),
**IBM Plex Mono** (metadata, timestamps, labels). All via `next/font` with `display: swap`.

## Wordmark
"PhyAI" set in Plex Sans semibold, followed by "WIRE" in Plex Mono caps reversed out of an ink tag, like a
wire-service slug (AP/Reuters style). The amber pulse mark stays as the icon.

## Signature components
- **Ruler section heads** (`.sh`): a 1px ink rule with a 24px tick pattern above every section title.
- **Signal meter**: 5 bars, fill = score quintile, coloured by vertical. Text alternative via `aria-label`.
- **Keycap source badges** (`.src`): a 3-letter glyph per channel (PUB, SUB, VC, R/, X, ARX, GH, HN, CO).
- **Scope panels**: The Brief and the TAM→SAM→SOM flow; amber readings on near-black.
- **Estimate badge**: every modelled number (SAM, SOM) carries an amber `ESTIMATE` tag.

## Layout
- 1240px max content width, fluid gutters (`clamp`), 12-col mental grid.
- ≤900px: primary nav moves to a scrollable sub-nav bar; filters become horizontally scrolling chip rows.
- ≤640px: charts swap to compact variants (stacked spectrum, measured Sankey), wide tables scroll with an edge fade.

## Charts
Open-source only: `d3-scale` + `d3-shape` for server-rendered SVG, `d3-sankey` for the interactive
model. No chart is decorative: each has a text label for every value and an `aria-label` summary.

## Motion & accessibility
- Motion is limited to the live pulse dot, fresh-item pill and Sankey transitions; all disabled under
  `prefers-reduced-motion`.
- Skip link, visible focus rings (2px ink/amber), semantic landmarks, ≥4.5:1 text contrast,
  44px touch targets on mobile chips.
- Times are always shown in IST (Asia/Kolkata) and labelled.

## Content rules
- Every fact, deal and estimate carries a source link and date. Unknown = blank, never guessed.
- Headline-parsed funding is labelled **Detected / unverified** until added to the deal log.
- No news aggregators (no Google News). Original publishers only.
