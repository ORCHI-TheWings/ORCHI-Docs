<!-- diagram-design-profile
name: ORCHI Capstone (Figma)
slug: orchi-capstone
source-url: https://www.figma.com/design/HeMRbwe5cysd8XwUDOaCYm/?node-id=26-11732
created: 2026-11-13
updated: 2026-11-13
notes: Mapped from figma-raw.md (read-only Figma MCP dump of node 26:11732, a lo-fi greyscale web-app wireframe with no variables or styles); accent #454545 with solid #dedede focal tint and 2px stroke, no hue, link = ink; Noto Sans KR 400/700 exact, Noto Sans Mono and Noto Serif KR are skill defaults; dark column derived (unverified)
-->

# Style Guide

**The single source of truth for colors, typography, and tokens.** Every diagram draws from this — not from hex values inlined in other reference files. If you want to change the visual skin of Diagram Design, change this file.

Active skin: **ORCHI Capstone — Figma wireframe** (mapped on 2026-11-13 from `figma-raw.md`, a read-only Figma MCP dump of node `26:11732`, the frame `종합 피드백` in file `HeMRbwe5cysd8XwUDOaCYm`). The source is an achromatic lo-fi wireframe: white cards with 1px outlines on a light-grey canvas, near-black `#222` ink, one dark-grey emphasis `#454545`, and a `#dedede` selected surface. There is no hue anywhere, so focus is carried by **fill and stroke weight, not color**. The file binds no variables or named styles; every light value below is a raw hardcoded value from the design context. The dark column is derived by the inversion rule, not from a designed dark theme. Swap these values (or run `onboarding.md`) and every new diagram inherits the new skin without touching any type-specific logic.

To generate your own from a website URL, see `onboarding.md`.

---

## Tokens

### Semantic roles

Every token is referred to by **semantic role**, not by its hex value. Type references (`type-*.md`) and SKILL.md say `accent`, not `#454545`.

| Role          | Purpose                                  | Default (light)                                                                                     | Default (dark)                                                                      |
| ------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `paper`       | Page background, default node fill       | `#f3f3f3` (Figma sidebar `26:11747` / status chip `26:11775` bg; canvas eyeballed as the same grey) | `#222222` (derived: light `ink`, inverted)                                          |
| `paper-2`     | Diagram container bg, secondary fill     | `#ffffff` (Figma service frame `26:11746` / result card `26:11788` surface)                         | `#2f2f2f` (derived: paper @ 0.06 on `#222222`, raised like the light white surface) |
| `ink`         | Primary text, primary stroke             | `#222222` (Figma primary text, `26:11772`)                                                          | `#f3f3f3` (light paper, inverted)                                                   |
| `ink-strong`  | High-contrast text on solid accent fills | `#ffffff` (Figma white; derived — the dark-grey accent needs light text)                            | `#222222` (derived: inverted)                                                       |
| `muted`       | Secondary text, default arrow stroke     | `#6b6b6b` (Figma caption text, `26:11785`, `26:11791`)                                              | `#aaaaaa` (derived: paper @ 0.65 on `#222222`)                                      |
| `soft`        | Sublabels, boundary labels               | `#6e6e6e` (derived: lightest grey ≥ 4.5:1 on paper; no Figma token)                                 | `#a7a7a7` (derived: inverted)                                                       |
| `rule`        | Hairline borders                         | `rgba(34,34,34,0.22)` (= Figma `#c5c5c5` on paper; `26:11771`, `26:11867`)                          | `rgba(243,243,243,0.22)`                                                            |
| `rule-solid`  | Stronger borders, baselines              | `rgba(34,34,34,0.43)` (= Figma `#999` on paper; outer frame border `26:11746`)                      | `rgba(243,243,243,0.43)`                                                            |
| `accent`      | Focal / 1–2 max per diagram              | `#454545` (Figma judged-coverage fill `26:11813`; the file's only emphasis color)                   | `#d0d0d0` (derived: inverted)                                                       |
| `accent-tint` | Fill for accent-bordered boxes           | `#dedede` (solid; Figma active navigation item `26:11760`)                                          | `#373737` (derived: inverted, solid)                                                |
| `link`        | HTTP/API calls, external arrows          | `#222222` (= `ink`; no second hue)                                                                  | `#f3f3f3`                                                                           |

> **Brand palette source:** `figma-raw.md` § Colors in use, all raw values from `get_design_context` on node `26:11732`. `get_variable_defs` returned `{}` on `26:11732`, `26:11746` and `26:11788`, so no token names exist. Text `#222` (dominant) and `#6b6b6b` (captions); surfaces `white` (service frame, cards, buttons), `#f3f3f3` (sidebar, chips) and `#dedede` (active navigation tile); borders `#c5c5c5` (cards, chips, buttons, dividers) and `#999` (outer frame); emphasis `#454545` (judged portion of the coverage bar). Contrast on light paper: `ink` 14.34:1, `muted` 4.80:1, `accent` 8.64:1 (all AA). **No second hue exists**, so `link` arrows use solid `ink` and read as "external, not default" against `muted` default arrows by value alone. Figma's `#c5c5c5` and `#999` borders sit below 3:1 on paper (1.56:1, 2.57:1); they become `rule` / `rule-solid` for decorative hairlines only, and every node outline and arrow uses `ink`, `muted`, `soft`, `accent` or `ink @ 0.55` instead (see [Node type → treatment](#node-type--treatment)). `paper` is not pure white: the white Figma surface stays available as `paper-2` and as the `backend` node fill, which reproduces the source's white cards on a light-grey canvas. `soft`, `ink-strong`, the 0.22 / 0.43 rule opacities and the whole dark column are derived values, not Figma values; mark them 미검증 until a dark variant is actually rendered and reviewed. The SVG-asset fills (pending-coverage hatch `26:11814`, unsupported-coverage dotted box `26:11816`, navigation icons) were not returned as values and are not used. The file has no status colors (success, warning, error) and no gradients. Fonts: everything is Noto Sans KR Regular 400 / Bold 700 (exact on Google Fonts); the mono and serif voices are skill defaults, not Figma tokens (see [Typography](#typography)).

### Contrast contract

Every token must clear the threshold for each role it plays, against the background it actually sits on, in both skins. `scripts/verify-contrast.py` computes the WCAG 2.x ratio for every row above against the `paper` of its skin (`ink-strong` against the 0.85 `accent` fill it labels) and fails CI when one falls short.

| Use                                                                                                       | Minimum vs. its actual background                 |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Regular text, including any `soft`, `link`, or `accent` used as text                                      | 4.5:1                                             |
| Large text (24px+, or 18.7px+ at weight 600+)                                                             | 3:1                                               |
| Essential non-text marks: lines, arrows, borders, focus outlines, data points                             | 3:1 against the adjacent color                    |
| Decorative rules and translucent tints (`rule`, `rule-solid`, `paper-2`, `accent-tint`, fills at opacity) | No minimum, but never the only carrier of meaning |

- **A token used in several roles must pass each one.** `accent` is a stroke in one place and a label in another, so it is held to 4.5:1, not the 3:1 its strokes alone would need. Don't assume a token is non-text because it usually is.
- **Translucent colors are composited first.** An `rgba()` fill or stroke is blended over `paper` before its ratio is measured. A value that clears the bar at full strength can fail at 0.5 opacity.
- **Surfaces other than `paper` cost contrast.** Inside an `accent-tint` box or on `paper-2` every ratio drops. Measure text placed there against that surface, not against `paper`.
- **Current values:** light (on `#f3f3f3`) `ink` 14.34:1, `muted` 4.80:1, `soft` 4.60:1, `link` 14.34:1, `accent` 8.64:1, `ink-strong` 6.39:1 on the 0.85 `accent` fill (`#5f5f5f`); dark (on `#222222`) `ink` 14.34:1, `muted` 6.85:1, `soft` 6.61:1, `link` 14.34:1, `accent` 10.32:1, `ink-strong` 7.85:1 on the 0.85 `accent` fill (`#b6b6b6`).
- **This skin's other surfaces.** On light `paper-2` (`#ffffff`) every text token rises (`soft` 5.10:1 is the lowest). On light `accent-tint` (`#dedede`) `ink` reads 11.83:1 and `accent` 7.13:1, but `muted` (3.96:1) and `soft` (3.79:1) **fail**: text inside a focal box uses `ink` or `accent`, never `muted` or `soft`. On the dark tint (`#373737`) every text token passes (`soft` 4.95:1 is the lowest); on dark `paper-2` (`#2f2f2f`) `soft` reads 5.56:1.

### Inversion rule (light → dark)

Any `rgba(34,34,34, X)` in light becomes `rgba(243,243,243, X)` in dark. Same opacities, RGB flipped: dark paper is the light ink (`#222222`) and dark ink is the light paper (`#f3f3f3`). A solid grey `g` that equals `ink @ a` on paper becomes `paper @ a` on dark paper, which is `277 − g` per channel (`#6b6b6b` → `#aaaaaa`, `#dedede` → `#373737`). The accent has no hue to shift; it inverts like every other grey (`#454545` → `#d0d0d0`), which already reads brighter on dark paper. Raised surfaces are the exception: `paper-2` and the `backend` white fill stay _lighter_ than dark paper (`paper @ 0.06` → `#2f2f2f`, `paper @ 0.04` → `#2a2a2a`) instead of mirroring to a value darker than paper.

### Series palette (multi-series chart types only)

A small set of greys for chart types that genuinely need to distinguish multiple overlapping entities (currently: **radar**). The "1-focal" rule still holds — `accent` is reserved for the focal series; the palette below covers the rest. **Not Figma tokens:** the source has no series colors, so this skin derives a grey ladder (every stroke ≥ 3:1 on paper in both columns) and pairs each step with a dash pattern, following the Figma coverage bar's own encoding (solid / hatched / dotted segments, eyeballed). No hue is introduced.

| Token      | Light     | Dark      | Notes                                                  |
| ---------- | --------- | --------- | ------------------------------------------------------ |
| `series-1` | `#303030` | `#e5e5e5` | Non-focal series; solid stroke (11.89:1 / 12.63:1)     |
| `series-2` | `#555555` | `#c0c0c0` | Non-focal series; dashed `6,3` (6.72:1 / 8.74:1)       |
| `series-3` | `#666666` | `#afafaf` | Non-focal series; dotted `2,3` (5.17:1 / 7.25:1)       |
| `series-4` | `#777777` | `#9e9e9e` | Non-focal series; long dash `10,4` (4.04:1 / 5.94:1)   |
| `series-5` | `#858585` | `#909090` | Non-focal series; dash-dot `8,3,2,3` (3.33:1 / 4.98:1) |

Fills sit at `0.08` opacity light, `0.10` dark (greys stack into mud faster than hues); strokes use the full color with the listed dash pattern, which is mandatory because grey value alone is not a reliable series key. The focal series is `accent` at `stroke-strong` (2px) solid over an `accent-tint` fill. **Don't backfill these tokens to non-chart types** — architecture, swimlane, etc. continue to use muted-ink variants. The series palette is opt-in for diagrams where overlapping shapes demand distinguishable color, not a license to add color elsewhere.

### Terminal skin (opt-in alternate)

A self-contained palette for the terminal-window primitive (see `primitive-terminal.md`) — a CLI-chrome register for dev-tool posts and technical social cards. It does not replace the default skin above and isn't affected by onboarding; it's a second, fixed skin you opt into per-diagram.

| Token                  | Hex                    | Purpose                                                          |
| ---------------------- | ---------------------- | ---------------------------------------------------------------- |
| `terminal-page`        | `#0a0a0a`              | Page background behind the window                                |
| `terminal-paper`       | `#141414`              | Window body, node fill                                           |
| `terminal-bar`         | `#1b1b1b`              | Titlebar strip                                                   |
| `terminal-border`      | `#2b2b2b`              | Window border, hairlines                                         |
| `terminal-ink`         | `#f5f5f5`              | Primary text, primary stroke (same white-smoke as default `ink`) |
| `terminal-muted`       | `#9a9a9a`              | Secondary text, sublabels, ring stroke                           |
| `terminal-soft`        | `#5c5c5c`              | Tertiary — inactive dots, spokes                                 |
| `terminal-accent`      | `#ff5a36`              | The one accent — focal station, prompt sign, active dot          |
| `terminal-accent-tint` | `rgba(255,90,54,0.12)` | Fill for accent-bordered boxes                                   |

**1-accent rule still holds.** Everything that isn't `terminal-ink` or `terminal-muted`/`terminal-soft` should be `terminal-accent` — never introduce a second hue.

---

## Typography

| Role          | Family         | Size    | Weight                                                                                                              | Usage                           |
| ------------- | -------------- | ------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `title`       | Noto Sans KR   | 1.75rem | 700                                                                                                                 | Page H1                         |
| `node-name`   | Noto Sans KR   | 12px    | 700                                                                                                                 | Human-readable labels           |
| `sublabel`    | Noto Sans Mono | 9px     | 400                                                                                                                 | Port, protocol, URL, field type |
| `eyebrow`     | Noto Sans Mono | 7–8px   | 500, tracked 0.18em, uppercase                                                                                      | Type tags, axis labels          |
| `arrow-label` | Noto Sans Mono | 8px     | 400, tracked 0.06em                                                                                                 | Arrow annotations               |
| `callout`     | Noto Serif KR  | 14px    | 400, `font-style: italic` (Latin from Noto Serif's true italic; Hangul synthesized — Noto Serif KR ships no italic) | Editorial asides only           |

Sources: `title` and `node-name` are the Figma file's only family, Noto Sans KR Bold 700 (top-bar title `26:11772`, section and card headings `26:11811`, `26:11789`); supporting prose (page subtitle, HTML card body, legend body) uses Noto Sans KR Regular 400, the Figma body and caption weight (`26:11868`, `26:11785`). Sizes follow the skill's role ramp (`output-spec.md`), not the Figma 10–19px UI sizes. The `sublabel` / `eyebrow` / `arrow-label` mono and the `callout` serif are **skill defaults, not Figma tokens**. Type references that write weight 600 for names take 700 in this skin; 600 is not loaded, and font matching would resolve it to 700 anyway.

### Font stack

```html
<link
  href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Sans+Mono:wght@400;500&family=Noto+Serif:ital@0;1&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;700&family=Noto+Serif+TC:wght@400&display=swap"
  rel="stylesheet"
/>
```

Role stacks (the shipped templates' `--font-*` variables take these values):

```css
--font-sans:
  "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif; /* title, node-name, prose */
--font-mono:
  "Noto Sans Mono", ui-monospace, monospace; /* sublabel, eyebrow, arrow-label */
--font-serif:
  "Noto Serif", "Noto Serif KR", "AppleMyungjo", "Batang", serif; /* callout only */
```

The shipped templates style `h1` with `var(--font-serif)` at weight 400; in this skin the page H1 takes `var(--font-sans)` at 700. The serif stack is used only by callouts.

### Font source

The font source decides whether a diagram makes any network request. It is a skin setting, so a saved profile carries it too.

Font source: `web`

| Value           | What ships                                                                                                    | Network                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `web` (default) | The Google Fonts `<link>` above; text renders in Noto Sans KR, Noto Sans Mono, and Noto Serif / Noto Serif KR | One stylesheet request to `fonts.googleapis.com`, plus the font files |
| `system`        | No font `<link>`; every family stack falls through to the platform's own serif, sans, and monospace faces     | None                                                                  |

Use `system` when the user asks for offline output, system fonts, or no Google Fonts, or when this line says `system`. In `system` mode:

- Omit the font `<link>` (and the export `@import`) entirely. Keep every `font-family` stack as written: each one already ends in a generic family (`serif`, `system-ui, sans-serif`, `ui-monospace, monospace`), so a viewer who has Noto Sans KR installed still gets it and everyone else gets their system face (Apple SD Gothic Neo or Malgun Gothic for Hangul).
- Fallback faces have different metrics from Noto Sans KR, so keep the 8px label padding intact rather than trimming boxes to the Noto Sans KR measurement.
- Export with `python3 scripts/export_svg.py <file> --system-fonts`, and verify with `python3 scripts/self_check.py --offline <file>`, which fails if the Google Fonts link is still present.

The render linter's default run (`lint-render.py` with network blocked) measures exactly this fallback rendering, so every shipped template and example is already checked in system-font mode.

To keep the skin's faces with no network at all, install Noto Sans KR, Noto Sans Mono, Noto Serif, and Noto Serif KR locally (all SIL Open Font License) and use `system`: the stacks resolve to the installed faces first.

### Korean labels

This skin is Korean-first and uses one family for words: `title` and `node-name` are both Noto Sans KR 700, so a Korean `<text>` element needs no family extension — it only carries local fallbacks for offline viewing:

```svg
<text font-family="'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif" font-weight="700">결제 서비스</text>
```

Noto Sans KR ships in the font link above at 400, 500 and 700 (Figma Regular, the register-switch weight, Figma Bold), so the web font resolves before any locally installed one and the same file renders identically on macOS, Windows, and a reviewer's browser. Page titles use the same stack at 700; this skin has no serif title. The only serif is the callout, `'Noto Serif', 'Noto Serif KR', serif` in italic: Noto Serif KR ships no italic, so a Korean callout renders a synthesized oblique. Noto Sans Mono carries no Hangul, which is why the register switch below exists. Google's `css2` endpoint slices Korean by unicode-range, so a diagram with a handful of Korean labels downloads only the slices it touches.

**Width budget.** Measure per character, not per script: **every Unicode wide or full-width character costs 1em, every other character costs its face's Latin advance** (0.60em sans, 0.62em mono), and nonspacing/enclosing marks cost nothing. Sum over the string and multiply by the font size for the text width, then add padding and round the box up to the next multiple of 4. `verify-treemap.py` enforces exactly this text width for treemap cell labels; the padding and rounding are authoring convention, and no other type carries an automatic check, so on those the budget is yours to hold.

Counting by script is the trap. `주문 v2.1` is two full-width syllables and five narrow characters; a formula that tallies Hangul, Latin letters, and spaces silently drops `2`, `.`, and `1` and sizes the box for four of its seven characters. Every rendered character costs something — measure per character, never per script.

Three rules follow from Hangul metrics:

- **Sublabels stay Latin.** Ports, protocols, field types, and URLs are Latin anyway — keep `Noto Sans Mono` there and don't translate them. Hangul in a 9px mono sublabel is unreadable and has no mono face to fall back to. A sublabel that is Korean prose rather than a value switches register by the third rule below.
- **Floor of 12px.** Hangul goes muddy below 12px. If a Korean name doesn't fit at 12px, cut the name — don't shrink the type.
- **Arrow labels, eyebrows, legend text, and Korean-prose sublabels switch register.** Those slots are 7–9px Noto Sans Mono, the short ones uppercase and tracked, which Hangul has neither a face nor legibility for. A Korean label in one of those slots becomes 12px Noto Sans KR at weight 500 with no tracking and no uppercase transform, and its mask rect grows to match (16px tall, width from the budget above, still rounded to a multiple of 4). Latin labels in the same diagram keep the mono treatment.

**Load-bearing rule:** Mono is for _technical_ content (ports, commands, URLs, field types). Names go in Noto Sans KR 700. Page title is Noto Sans KR 700. Italic serif (Noto Serif, then synthesized Noto Serif KR) is reserved for annotation callouts (see `primitive-annotation.md`). **Never JetBrains Mono** as a blanket "dev" font.

### Traditional Chinese labels

Noto Sans KR is a Korean face, and Noto Sans Mono and Noto Serif carry no Han. A Traditional Chinese `<text>` element extends its own family — never swap the skin:

```svg
<text font-family="'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif" font-weight="700">請求項比對</text>
```

Noto Sans TC comes first so Han takes its Traditional forms; its Latin glyphs share the Noto Sans KR design, so mixed labels stay consistent. Both Noto TC faces ship in the font link above (Noto Sans TC at 400, 500 and 700 so names keep this skin's 700), so the web font resolves before any locally installed one and the same file renders identically on macOS, Windows, and a reviewer's browser. The local families follow it for offline viewing. Page titles use the same sans stack at 700; a Chinese callout takes `'Noto Serif', 'Noto Serif TC', serif`, or a mixed Latin/Han callout resolves Han through the platform's generic serif and the two halves disagree. Google's `css2` endpoint slices Chinese by unicode-range, so a diagram with a handful of Chinese labels downloads only the slices it touches.

**Width budget.** The per-character contract above is unchanged: every Unicode wide or full-width character costs 1em, every other character costs its face's Latin advance, and nonspacing marks cost nothing. Full-width punctuation — `（）「」，。：` — is wide and costs 1em as well, which is the part most often dropped.

Counting by script is the trap. `請求項 v2.1` is three full-width characters and five narrow ones; a formula that tallies Han and Latin letters silently drops `2`, `.`, and `1` and sizes the box for six of its nine characters.

Three rules follow from Han metrics, mirroring the Hangul ones:

- **Sublabels stay Latin.** Ports, protocols, field types, and URLs are Latin anyway — keep `Noto Sans Mono` there and don't translate them. Han in a 9px mono sublabel is unreadable and has no mono face to fall back to. A sublabel that is prose rather than a value may be Chinese, but it then switches register by the third rule below.
- **Floor of 12px.** Han packs more strokes than Hangul into the same em box, so the 12px floor binds at least as hard here. If a Chinese name doesn't fit at 12px, cut the name — don't shrink the type.
- **Arrow labels, eyebrows, and legend text switch register.** Those slots are 7–8px Noto Sans Mono, uppercase and tracked, which Han has neither a face nor legibility for. A Chinese label in one of those slots becomes 12px Noto Sans TC at weight 500 with no tracking and no uppercase transform, and its mask rect grows to match (16px tall, width from the budget above, still rounded to a multiple of 4). Latin labels in the same diagram keep the mono treatment.

Simplified Chinese takes the same three rules with the Simplified stack (`'Noto Sans SC'`, `'PingFang SC'`, `'Microsoft YaHei'`). That face does not ship in the link, so Simplified labels still resolve through whatever the viewer has locally.

### Cyrillic labels

Noto Sans KR and Noto Sans Mono both ship Cyrillic (Google Fonts subsets `cyrillic` for Noto Sans KR; `cyrillic` and `cyrillic-ext` for Noto Sans Mono; checked in the `css2` response on 2026-11-13), so names, titles, sublabels, arrow labels, eyebrows, and legend text in Bulgarian, Russian, Ukrainian, or Serbian keep the Latin treatment: same faces, sizes, tracking, and uppercase. There is no register switch: Hangul and Han switch register because Noto Sans Mono has no face for them, and Noto Sans Mono does cover Cyrillic.

Titles need no extension in this skin, because the title face is Noto Sans KR. Callouts do: Noto Serif ships Cyrillic, upright and italic, so a Cyrillic callout takes the callout stack `'Noto Serif', 'Noto Serif KR', serif` unchanged.

**Noto Serif goes ahead of the CJK serifs.** When a stack also lists `'Noto Serif KR'` or `'Noto Serif TC'`, put `'Noto Serif'` ahead of them. Google Fonts slices Cyrillic into those faces as well, so a stack that reaches a CJK face first draws its Cyrillic from it. That is why this skin's callout stack puts `'Noto Serif'` before `'Noto Serif KR'`; Noto Serif has no Hangul or Han, so Korean and Chinese callouts pass straight through it.

**Width budget.** The per-character contract above is unchanged: every character costs its face's Latin advance (0.60em sans, 0.62em mono). Noto Sans Mono is monospaced: a Cyrillic glyph advances exactly as far as a Latin one, so sublabels, arrow labels, eyebrows, legend text, and their mask rects are sized as for Latin. Noto Sans KR is proportional. Its wide Cyrillic letters, capitals and lowercase alike (such as `Ж Ш Щ Ю Ы`, `ж ш щ ы ю`), run past the 0.60em average: `Шкаф ODF-2` at 12px is budgeted at 72px and draws wider. Rounding the box up to a multiple of 4 recovers at most 3px, so it is not the remedy. Leave the overshoot in the box padding and measure a Cyrillic sans name in the browser — `verify-treemap.py` holds the budget, not the drawn width, so it will not catch the overshoot.

Counting by script is still the trap. `Шкаф ODF-2` is four Cyrillic letters, a space, three Latin letters, a hyphen, and a digit; a formula that tallies Cyrillic letters, Latin letters, and spaces silently drops `-` and `2` and sizes the box for eight of its ten characters.

**Preserve printed labels.** A label the reader matches against a physical thing — a cabinet, a splice closure, a port map — carries the exact printed string. Don't transliterate it and don't re-case it; if one has to sit in an uppercase slot such as an eyebrow, drop the transform for that label rather than re-case the printed string. `Шкаф ODF-2` stays `Шкаф ODF-2`, not `Shkaf ODF-2`.

---

## Stroke, radius, spacing

| Token            | Value | Use                                                                                                                   |
| ---------------- | ----- | --------------------------------------------------------------------------------------------------------------------- |
| `stroke-thin`    | `0.8` | Tag-box outlines, leaf nodes (skill default; the Figma file has no sub-pixel strokes)                                 |
| `stroke-default` | `1`   | Most strokes (Figma: 1px solid everywhere)                                                                            |
| `stroke-strong`  | `2`   | Emphasis strokes: the `focal` outline and the `accent` headline arrow (derived; weight carries focus in place of hue) |
| `radius-sm`      | `2`   | Small tags: type tags, badges, chips (Figma chips and buttons use 3px; held at the skill's `rx=2` tag rule)           |
| `radius-md`      | `0`   | Node boxes (Figma result cards `26:11788` are sharp)                                                                  |
| `radius-lg`      | `0`   | Containers, rings (Figma service frame `26:11746` and coverage bar `26:11812` are sharp)                              |
| `grid`           | `4`   | Every coord, size, and gap is divisible by 4 (hard rule)                                                              |

- **Radius override for type references.** Type references write literal radii. In this skin every _box_ (node, card, cell, bar, artifact chip, zone, cluster, frame, nested ring) takes `0`, whatever `rx` it is written with; every _tag_ (type tag, badge, WIP chip, data chip, operator tab) takes `radius-sm` = 2. Radii that carry shape meaning stay as written: the flowchart start/end oval (`rx=20`), circles, dots, and legend swatches. The HTML framed container and summary cards (`layout-budget.md`: 8px / 6px) take 0 too. `0` is the "none" option in SKILL.md §4; Figma's 3px small-part radius maps to the 2px tag rule.
- **Strokes.** 1px like the Figma file. `stroke-strong` (2px) is reserved for focus: the `focal` outline and the `accent` headline arrow. Type references that give the focal stroke 1.2–1.6 take 2 here. 1px strokes keep their `.5` offsets; 2px strokes sit on whole-pixel coordinates.
- **Shadows.** None. The Figma file uses none, and diagrams never use them.
- **Spacing.** The Figma rhythm (content padding 28, section gap 24, card padding 16, card gap 12, heading gap 10, chip gap 8) is not imported; the 4px grid governs, and Figma's 8 / 12 / 16 / 24 steps already sit on it. The source's density is medium-low, with generous white space, so prefer the low end of each type's node budget.

---

## Node type → treatment

Semantic role combinations — reference these by name in type specs.

| Type              | Fill                             | Stroke                                  |
| ----------------- | -------------------------------- | --------------------------------------- |
| `focal` (1–2 max) | `accent-tint` (`#dedede`, solid) | `accent` at `stroke-strong` (2px) solid |
| `backend`         | `#ffffff` (white)                | `ink` 1px                               |
| `store`           | `ink @ 0.05`                     | `muted` 1px                             |
| `external`        | `ink @ 0.03`                     | `ink @ 0.55` 1px                        |
| `input`           | `muted @ 0.10`                   | `soft` 1px                              |
| `optional`        | `ink @ 0.02`                     | `ink @ 0.55` dashed `4,3`               |
| `security`        | `accent @ 0.05`                  | `accent` 1px dashed `4,4`               |

**Focus without hue.** The Figma file marks its selected state (active navigation item `26:11760`) with a `#dedede` tile, a filled dark-grey icon and a bold label, never with color. Diagrams do the same: a `focal` node is the only node with the solid `#dedede` fill **and** the only node with a 2px solid outline. Against `backend` (white fill, 1px `#222` outline) it differs in both fill value and stroke weight, so it survives greyscale printing and color-blind viewing. Its name stays `ink` 700; `accent` text (`#454545`) is too close to `ink` (`#222`) to read as emphasis, so don't rely on it. An optional third cue echoes the filled active icon: a filled `accent` type tag with `ink-strong` text, counted as part of the same focal element. The washed types (`store` ≈ `#e9e9e9`, `input` ≈ `#e5e5e5`, `security` ≈ `#eaeaea`, `external` ≈ `#ededed` on paper) sit close to `#dedede` in value, so the 2px solid outline, not the fill, separates focal from them: never give any other node a 2px outline. Inside a focal box, sublabels use `ink` or `accent` (`muted` 3.96:1 and `soft` 3.79:1 on `#dedede` fail).

**Outline contrast.** Every node outline clears 3:1 against paper and against its own fill. Figma's `#c5c5c5` card outline (1.56:1) is replaced by `ink`. The shipped translucent outlines (`ink @ 0.20–0.30`, `accent @ 0.50`) fail on `#f3f3f3`, so `external` and `optional` take `ink @ 0.55` (`#808080` on paper: 3.56:1 vs paper, 3.37:1 vs its own `#ededed` fill), and `security` takes full `accent`, distinguished from focal by its 1px dashed line. Type references that hard-code lower node-outline opacities (for example `ink @ 0.30` for External/Cloud) take `ink @ 0.55` here. Labelled zone, cluster and frame outlines stay decorative `rule`-weight hairlines, because their label carries the meaning.

**Text inside nodes.** Pick the text role from the fill it sits on, not from the slot. `muted` and `soft` clear 4.5:1 only on `paper` and on white: on the composited fills they read `muted` 3.96 / `soft` 3.79 (`focal`, `#dedede`), 4.25 / 4.06 (`input`, ≈`#e5e5e5`), 4.37 / 4.18 (`store`, ≈`#e9e9e9`) and 4.54 / 4.34 (`external`, ≈`#ededed`). So: on `backend` (white) sublabels are `muted` and tag text is `ink`; inside `focal` sublabels and tag text are `ink` (11.83:1); inside `input`, `store` and `external` sublabels and tag text are `accent` (`#454545`, 7.64–8.17:1). Node names stay `ink` 700 everywhere, and `soft` is never used for text inside a node. Text on the open canvas (arrow labels, legend, callouts) keeps the roles as written.

**Arrows.** Default arrows are `muted` 1px (4.80:1). `link` arrows are `ink` 1px solid and read stronger than the default by value alone. The headline path is `accent` at `stroke-strong` (2px) with the `arrow-accent` marker; weight, not hue, carries it. Optional, passive, return and async flows stay dashed `5,4`.

**Dark column.** `backend` fill is `paper @ 0.04` (`#2a2a2a`); `focal` is `#373737` with a 2px `#d0d0d0` outline; the other fills composite over `#222222` the same way (all outlines ≥ 4.9:1 against their fill).

---

## Customizing the skin

Four options:

1. **Run onboarding** — see `onboarding.md`. Drop a URL; the skill extracts the palette + fonts and rewrites this file.
2. **Edit by hand** — change the hex values in the tables above. Run the pre-output taste gate afterward to verify the accent still reads as "focal" against the new paper color.
3. **Brand handoff** — paste your existing design-token JSON into a new section here and map its tokens to the semantic roles above.
4. **Client profiles** — save and switch named skins, or bind one to a project, using `profiles.md`.

### Constraints (don't break these)

- **Contrast**: every text token (`ink`, `muted`, `soft`, `link`, and `accent`) must clear 4.5:1 on `paper`, in both skins. See the [contrast contract](#contrast-contract); `scripts/verify-contrast.py` checks it.
- **One accent**: pick one color for `accent`. Two accents erases the focal signal.
- **No rainbow palette**: if your brand ships 8 colors, pick 3 (paper, ink, accent). The rest become `muted` variants.
- **Serif + sans + mono**: three families, not more. If brand typography is all sans, keep Instrument Serif for `title` and `callout` anyway — the contrast is load-bearing. **This skin's exception (requester decision):** source fidelity wins, so `title` is Noto Sans KR 700 like the Figma file and the serif voice survives only in `callout` (Noto Serif / Noto Serif KR). The three voices remain: Noto Sans KR, Noto Sans Mono, Noto Serif KR.
- **Paper is warm-neutral, not pure white**: pure white turns the design sterile. Pick a cream, bone, or light grey with a hint of warmth. **This skin:** `#f3f3f3` is a neutral light grey taken from the Figma file (requester decision); it is not pure white, and the white `backend` fill stays the brightest surface.
- **Dot pattern is optional, not default**: the 22×22 dot pattern is an opt-in "dotted paper" variant (good for long-form editorial hero diagrams). The default background is a clean `paper` fill, no pattern. When the pattern is enabled, it should sit at ~10% opacity of `ink` on `paper` — visible but quiet.
- **Container is clean by default**: the diagram sits directly on the page paper, no secondary container background or border. A framed variant (`paper-2` bg + `rule` border + 8px radius + padding) is available as an opt-in for card-heavy layouts, but don't reach for it by default — the extra chrome fights the figure. **This skin:** the framed variant uses `radius-lg` (0) and reproduces the Figma white service frame on the grey canvas.

---

## Brand fidelity receipt

Status: **pending user verification.** No diagram has been rendered with this skin yet, and the dark column is unrendered.

**Source.** `figma-raw.md` in this directory: a read-only Figma MCP dump made by a separate worker (`get_metadata` on `26:11732`; `get_variable_defs` on `26:11732`, `26:11746`, `26:11788`, all `{}`; `get_design_context` on `26:11732` with its render). This mapping did not access Figma live; every Figma value below is second-hand from that dump. Values the dump marks _eyeballed_ are low confidence.

**What the node is.** Frame `종합 피드백` ("overall feedback"), 860 × 1240: one desktop/tablet web-app screen in a low-fidelity wireframe style (a practice-result and feedback view), not a slide deck, mobile screen or component sheet. Service frame `26:11746` 820 × 1180 = sidebar 64 + workspace 756, with a 700px content column, result cards 344 × 128, a coverage bar 700 × 22, and problem rows 64 tall. The hidden screen switcher `26:11733` was not rendered and contributed nothing.

**Detected values.**

| Value                                             | Source node(s)                                             | Mapped to                                                             | Confidence                                                        |
| ------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `#222` text                                       | `26:11772`, dominant                                       | `ink`, `link`                                                         | high                                                              |
| `#6b6b6b` text                                    | `26:11785`, `26:11791`                                     | `muted`                                                               | high                                                              |
| `white` surface                                   | `26:11746`, `26:11788`, `26:11869`                         | `paper-2`, `backend` fill, `ink-strong`                               | high (value); medium (`ink-strong` use is derived)                |
| `#f3f3f3` surface                                 | `26:11747`, `26:11775`                                     | `paper`                                                               | high (value); medium (as the canvas, eyeballed "#f3f3f3–#f5f5f5") |
| `#dedede` active surface                          | `26:11760` (single use)                                    | `accent-tint`, solid                                                  | high (value); medium (one sample)                                 |
| `#454545` emphasis                                | `26:11813` (single use, a data fill)                       | `accent`                                                              | high (value); medium (one sample, used as a fill not a stroke)    |
| `#c5c5c5` border                                  | `26:11771`, `26:11867`, dominant                           | `rule` (`rgba(34,34,34,0.22)`)                                        | high                                                              |
| `#999` border                                     | `26:11746`                                                 | `rule-solid` (`rgba(34,34,34,0.43)`)                                  | high                                                              |
| Pending hatch, unsupported dotted box, nav icons  | `26:11814`, `26:11816`, icon SVGs                          | not used; their solid/hatch/dot idea informs the series dash patterns | low (eyeballed)                                                   |
| Radius 3px small parts, 0 on cards, frame and bar | `26:11775`, `26:11869`, `26:11751`; `26:11788`, `26:11746` | `radius-sm` 2, `radius-md` 0, `radius-lg` 0                           | high                                                              |
| Strokes 1px solid                                 | everywhere                                                 | `stroke-default` 1                                                    | high                                                              |
| Shadows: none                                     | design context code; screenshot (eyeballed)                | none                                                                  | high                                                              |

**Fonts.**

| Role                   | Family / weight                                         | Status                           | Source                                                                                                               |
| ---------------------- | ------------------------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `title`                | Noto Sans KR 700                                        | `exact` (Google Fonts)           | Figma Bold, `26:11772`                                                                                               |
| `node-name`            | Noto Sans KR 700                                        | `exact` (Google Fonts)           | Figma Bold, `26:11811`, `26:11789`                                                                                   |
| `sublabel`             | Noto Sans Mono 400                                      | skill default, not a Figma token | Figma has no mono face. Chosen as the Noto superfamily's mono: neutral, Latin and Cyrillic, sits beside Noto Sans KR |
| `eyebrow`              | Noto Sans Mono 500                                      | skill default, not a Figma token | as above                                                                                                             |
| `arrow-label`          | Noto Sans Mono 400                                      | skill default, not a Figma token | as above                                                                                                             |
| `callout`              | Noto Serif KR 400 italic (Latin from Noto Serif italic) | skill default, not a Figma token | Korean-capable Google serif; pairs with Noto Sans KR                                                                 |
| Korean register switch | Noto Sans KR 500, 12px                                  | skill rule                       | not a Figma weight; loaded for the switch                                                                            |
| Prose, subtitles       | Noto Sans KR 400                                        | `exact` (Google Fonts)           | Figma Regular, `26:11868`, `26:11785`                                                                                |

The font `<link>` above returned HTTP 200 from `fonts.googleapis.com/css2` on 2026-11-13 and served Noto Sans KR 400/500/700, Noto Sans Mono 400/500, Noto Serif 400 upright and italic, Noto Serif KR 400, Noto Sans TC 400/500/700 and Noto Serif TC 400. Rendered `getComputedStyle` verification is still pending until a diagram is built.

**Contrast (WCAG 2.x, computed).**

| Token                              | Light value            | vs `#f3f3f3` | Dark value             | vs `#222222` |
| ---------------------------------- | ---------------------- | ------------ | ---------------------- | ------------ |
| `ink`                              | `#222222`              | 14.34:1      | `#f3f3f3`              | 14.34:1      |
| `muted`                            | `#6b6b6b`              | 4.80:1       | `#aaaaaa`              | 6.85:1       |
| `soft`                             | `#6e6e6e`              | 4.60:1       | `#a7a7a7`              | 6.61:1       |
| `link`                             | `#222222`              | 14.34:1      | `#f3f3f3`              | 14.34:1      |
| `accent`                           | `#454545`              | 8.64:1       | `#d0d0d0`              | 10.32:1      |
| `ink-strong` on 0.85 `accent` fill | `#ffffff` on `#5f5f5f` | 6.39:1       | `#222222` on `#b6b6b6` | 7.85:1       |

Non-text marks: the `focal` stroke is 8.64:1 against paper and 7.13:1 against `#dedede`; `ink @ 0.55` is 3.56:1 against paper, 3.37:1 against `#ededed` and 3.43:1 against `#efefef`; `muted` arrows are 4.80:1. Decorative only: `rule` composites to `#c5c5c5` (1.56:1) and `rule-solid` to `#999999` (2.57:1).

**Dropped or adjusted.**

- `soft` has no Figma source. It was derived as the lightest grey that clears 4.5:1 on paper (`#6e6e6e`). The original idea, a step lighter than `muted`, was impossible: `#f3f3f3` leaves only four levels between Figma's `#6b6b6b` (4.80:1) and the 4.5:1 floor at `#6f6f6f`. On light paper `soft` is visually almost the same as `muted`, so separate them by size and slot, not value. **Low confidence as a design signal.**
- `paper` uses `#f3f3f3` instead of pure-white `#ffffff`, and white moves to `paper-2` and the `backend` fill (requester decision). `paper-2` is white rather than a darker derived step because it is the Figma container surface: framed containers and zones reproduce the white service frame, text contrast only rises on it, and no non-Figma grey is introduced. Trade-off: in types that fill a zone with `paper-2` and its nodes with white, nodes separate by outline only, as Figma's cards do on their white workspace.
- Node strokes were raised: Figma's `#c5c5c5` outline became `ink`; `external` and `optional` went from `ink @ 0.30` / `0.20` to `ink @ 0.55`; `security` went from `accent @ 0.50` to `accent`. Each change was needed to reach 3:1.
- `stroke-strong` went from 1.2 to 2 (derived), and `radius-sm` from 4 to 2, `radius-md` from 6 to 0 and `radius-lg` from 8 to 0, all to match Figma's flat shapes. Figma's 3px chip radius became 2.
- The series palette was replaced by a grey ladder with dash patterns (derived, not from Figma). The shipped sage / blue / mustard / rust / slate hues were dropped. **Low confidence.**
- The dark column is derived throughout by the inversion rule, with raised surfaces kept lighter than paper. **Unverified.**
- Not used: the SVG coverage fills and navigation icons (no values), the raster service mark, Figma's 10–19px UI type sizes (the skill ramp governs), the Figma spacing values that fall off the 4px grid (10, 9, 22, 18, 5, 30), and the hidden screen switcher.
