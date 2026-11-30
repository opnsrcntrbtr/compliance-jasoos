# Compliance Jasoos design system: the noir desk

One dark theme. A detective's desk at night during the monsoon: a dim desk, warm lamp light, manila paper, rubber stamps, pins and string. Paper carries evidence; the dark desk carries controls. Basis: the existing game, plus patterns noted in `docs/ui-loop/references.md`. UXKIN was not used (it needs a paid plan).

## Colour roles
Existing tokens keep their names and values. Contrast figures are WCAG ratios, calculated.

| Token | Value | Role |
|---|---|---|
| `--desk` / `--desk-raised` | #14161a / #1d2026 | page / panels |
| `--desk-line` | #2c3038 | decorative dividers only (1.37:1, too faint for a control edge) |
| `--line-strong` **new** | #6b7280 | edges of inputs, selects, tabs, ghost buttons (3.38:1 on raised) |
| `--paper` / `--paper-quiet` | #e9e4da / #a8a29e | text on desk (14.3 / 6.5) |
| `--manila` / `--manila-edge` | #efe4cc / #d9c9a3 | evidence, folders, witness speech |
| `--ink` / `--ink-quiet` | #1c1917 / #57534e | text on manila (13.9 / 6.1) |
| `--saffron-bright` / `--saffron` | #f0a04b / #9a4d06 | primary action, lamp light / same role on plain manila (4.8) |
| `--saffron-paper` **new** | #7a3f0a | saffron text on grained paper (6.0; `--saffron` is only 4.4 there) |
| `--teal-bright` / `--teal-ink` | #4fd1c0 / #0b5a54 | confirmed, links / same on manila (6.4) |
| `--stamp-red` **new** | #9f2a1d | red stamps and thread on manila only (5.9) |
| `--rain` **new** | #7f9bb3 | monsoon decoration, never text for meaning |

Colour never carries meaning alone: pair it with a word, shape or icon.

## Type
Source Serif 4 (headings, case titles), Inter (UI and body), JetBrains Mono (evidence text, stamps, scores). Local files only.
Scale (rem): `--t-xs .75` · `--t-s .85` · `--t-m 1` · `--t-l 1.15` · `--t-xl 1.35` · `--t-2xl 1.75` · `--t-3xl clamp(2.2rem, 6vw, 4.2rem)`. Nothing below .75rem. Prose lines 60 to 75 characters. Scores use tabular figures.

## Space, shape, depth
- Spacing (4-based): 4, 8, 12, 16, 24, 32, 48.
- Radius: `--r-paper 3px` (paper is near square) · `--r 10px` (desk panels) · `--r-pill 999px` (chips).
- Shadows: `--lift-paper: 0 1px 2px #0008, 0 8px 18px #0006` for paper on the desk; `--lift-over: 0 18px 48px #000a` for dialogs. No other shadows.

## Atmosphere
- Grain and paper texture come from inline SVG `feTurbulence` or CSS gradients. No image files, no downloads, no network.
- One lamp-light radial glow per screen, behind content.
- Rain is optional decoration: static or very slow, `aria-hidden`, never behind body text at a level that drops contrast.

## Motion
- Durations: 120 ms (hover, press), 250 ms (enter), 400 ms (stamp). Ease-out.
- Motion marks an event: new evidence, pin and string, stamp, tally. No idle loops except the "thinking" dots.
- All motion sits behind `prefers-reduced-motion: no-preference` **and** the in-game `.no-motion` switch.

## Components
- **Buttons:** primary (saffron fill, one per area), ghost (`--line-strong` edge), quiet (text). Hover, focus-visible (2px saffron ring), pressed, disabled (readable, not just faded). Targets at least 24px, 44px for main phone actions.
- **Case folder:** manila with a tab, case number, title, tag, status stamp.
- **Evidence card:** paper, pin at top, title in serif, text in mono. Pinned = red pin + "Pinned" word + string.
- **Stamp:** mono capitals, double border, slight rotation. Always real text.
- **Witness chat:** one row of tabs (portrait + first name), witness speech on manila, player on teal-tinted desk, system notes centred and dashed.
- **Score meter:** number first, parts as small chips, one line on desktop.
- **Panel:** `--desk-raised`, `--r`, 16 to 24px padding, serif heading.
- **Dialog / tour card:** manila, `--lift-over`, never covers the thing it points at.
- **Form controls:** styled switches and selects with visible `--line-strong` edges; native behaviour kept.
- **Empty state:** says what to do next, in the game's voice.

## Imagery
Original SVG drawn in code (`src/ui/art.ts`). No photos, no emoji as icons in the UI, no art or layout copied from another game or site.

## Layout
Content widths: 1040px (home), 820px (reading screens). Case screen: three panes on desktop, one pane at a time at 700px and below. Phone header stays under a quarter of the screen height. No sideways scroll at 320px.
