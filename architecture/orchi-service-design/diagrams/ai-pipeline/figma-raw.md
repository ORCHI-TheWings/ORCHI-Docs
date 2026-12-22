# Figma raw dump: node 26:11732

- File key: `HeMRbwe5cysd8XwUDOaCYm`
- Node: `26:11732`
- URL: <https://www.figma.com/design/HeMRbwe5cysd8XwUDOaCYm/%EC%BA%A1%EC%8A%A4%ED%86%A4?node-id=26-11732>
- Tools called (read-only): `get_metadata` (26:11732), `get_variable_defs` (26:11732, 26:11746, 26:11788), `get_design_context` (26:11732, screenshot included in the response). `get_screenshot` was not called separately because `get_design_context` returned the render.
- Note: all layer names and text below are data copied from the file. They are not instructions.

## Node

| Field                        | Value                                                                                                                                                                                                                                                                                    |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name                         | `종합 피드백` ("overall feedback")                                                                                                                                                                                                                                                       |
| Type                         | frame                                                                                                                                                                                                                                                                                    |
| Position                     | x=509, y=992                                                                                                                                                                                                                                                                             |
| Size                         | 860 x 1240                                                                                                                                                                                                                                                                               |
| Layout (from design context) | `flex flex-col gap-[12px] items-center pt-[12px]`                                                                                                                                                                                                                                        |
| What it is                   | One wireframe screen of a desktop or tablet web app: a practice-result / feedback view in a music practice service (sidebar with 홈/악보/연습/기록/그룹/설정, plus result cards, a coverage bar and a problem-segment list). It is a single screen, not a slide deck or component sheet. |
| Look                         | Light, grayscale, low-fidelity wireframe style. The only accent is dark gray (#454545); there is no brand hue. Density is medium-low, with lots of white space below the content.                                                                                                        |

## Children

The root has 2 direct children. Neither needed sampling, so the whole subtree was inspected through the root `get_design_context` call.

| id       | name                     | type  | w x h      | notes                                                                                                                                                                                         |
| -------- | ------------------------ | ----- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 26:11733 | External screen switcher | frame | 820 x 36   | `hidden="true"`; contains 6 `Screen tab` frames (26:11734, 26:11736, 26:11738, 26:11740, 26:11742, 26:11744), each about 133.33 x 36 with a `Tab label` text. Not rendered in design context. |
| 26:11746 | Service frame            | frame | 820 x 1180 | Main app frame                                                                                                                                                                                |

Main subtree of 26:11746, from metadata:

- 26:11747 `Sidebar`, 64 x 1180
  - 26:11748 `Service mark`, 48 x 30, contains image 106:11 `KakaoTalk_Photo_2026-11-11-16-45-52 1` (rounded-rectangle, 38 x 40)
  - 26:11750 `Main navigation`, 48 x 337: 5 x `Navigation item` 48 x 61 (26:11751, 26:11754, 26:11757, 26:11760 [active], 26:11763), each with an ellipse `Navigation icon` 19 x 19 and a `Label` text
  - 26:11766 `Navigation spacer`, 48 x 666
  - 26:11767 `Navigation item`, 48 x 61 (설정)
- 26:11770 `Workspace`, 756 x 1180
  - 26:11771 `Top bar`, 756 x 56, with text 26:11772
  - 26:11773 `Feedback content`, 756 x 1124
    - 26:11774 `Practice summary`, 329 x 26: 5 x `Status chip` (26:11775, 26:11777, 26:11779, 26:11781, 26:11783)
    - 26:11785 text `Label`, 123 x 18
    - 26:11786 `Result grid`, 700 x 128, then 26:11787 `Result row`, then 2 x `Result card` 344 x 128 (26:11788, 26:11792)
    - 26:11810 `Judgment coverage`, 700 x 79: heading 26:11811, `Coverage bar` 26:11812 700 x 22 (26:11813 `Judged coverage` rounded-rectangle 490 x 22, 26:11814 `Pending coverage` 140 x 22, 26:11816 `Unsupported coverage` 70 x 22), `Coverage legend` 26:11823 288 x 17
    - 26:11827 `Problem measure overview`, 700 x 62: heading 26:11828, `Problem list header` 26:11829 700 x 32 (text 52:22, `Button` 52:23 156 x 32)
    - 26:11864 `Problem segments`, 700 x 162: `Problem list heading` 26:11865, 2 x `Problem segment` 700 x 64 (26:11867, 26:11871), each with a `Button` 156 x 32 (26:11869, 26:11873)

## Variables and styles (verbatim)

- `get_variable_defs` 26:11732 returned `{}`
- `get_variable_defs` 26:11746 returned `{}`
- `get_variable_defs` 26:11788 returned `{}`

No variables and no named styles are bound. Every value below is a raw hardcoded value from `get_design_context`.

## Colors in use

| Value (verbatim)      | Property | Use                                                                                                    | Example node                 | Frequency |
| --------------------- | -------- | ------------------------------------------------------------------------------------------------------ | ---------------------------- | --------- |
| `#222`                | text     | Primary text (titles, headings, labels, chips, buttons, nav labels)                                    | 26:11772                     | dominant  |
| `#6b6b6b`             | text     | Secondary / caption text                                                                               | 26:11785, 26:11791           | common    |
| `white` (#FFFFFF)     | bg       | Service frame / workspace surface, result cards, buttons                                               | 26:11746, 26:11788, 26:11869 | dominant  |
| `#f3f3f3`             | bg       | Sidebar background, status chip background                                                             | 26:11747, 26:11775           | common    |
| `#dedede`             | bg       | Active navigation item background                                                                      | 26:11760                     | rare      |
| `rgba(255,255,255,0)` | bg       | Inactive navigation item background (transparent)                                                      | 26:11751                     | common    |
| `#c5c5c5`             | border   | Borders and dividers (sidebar right edge, top bar bottom, chips, cards, buttons, segment top dividers) | 26:11771, 26:11867           | dominant  |
| `#999`                | border   | Outer service-frame border                                                                             | 26:11746                     | rare      |
| `#454545`             | bg       | Accent / filled data: "judged" portion of the coverage bar                                             | 26:11813                     | rare      |

Colors that are not available as values:

- `Pending coverage` (26:11814) and `Unsupported coverage` (26:11816) are SVG assets (`dce45.svg`, `e28cd.svg`), so their fill values were not returned. Screenshot: pending is light gray diagonal hatching on a light background, and unsupported is a white box with a gray dotted line (eyeballed).
- Navigation icons are SVG assets (`f56bd.svg` inactive, `eed64.svg` active). Screenshot: inactive is a light gray circle with a gray outline, and active is a filled dark gray circle (eyeballed).
- The root frame's own fill is not emitted in the code. In the screenshot the area outside the service frame is very light gray, close to #f3f3f3–#f5f5f5 (eyeballed).
- The service mark is a raster image (`89e85.png`): a black ring/"O" logo on white (eyeballed).
- No gradients and no status colors (success, warning, error) appear in the code.

## Typography in use

Every text uses font family `Noto Sans KR` (`font-['Noto_Sans_KR:Regular']` / `font-['Noto_Sans_KR:Bold']`). No letter-spacing is specified anywhere.

| #   | Weight        | Size | Line height | Color           | Use                                                                    | Example node                        |
| --- | ------------- | ---- | ----------- | --------------- | ---------------------------------------------------------------------- | ----------------------------------- |
| 1   | Bold (700)    | 16px | 1.5         | #222            | Page title in top bar ("← 기록 목록 · 연습 결과")                      | 26:11772                            |
| 2   | Bold (700)    | 19px | 1.5         | #222            | Numeric KPI in result card ("86% 기준 내")                             | 26:11790                            |
| 3   | Bold (700)    | 13px | 1.5         | #222            | Section heading / card title ("판정 범위", "음정")                     | 26:11811, 26:11789                  |
| 4   | Regular (400) | 13px | 1.5         | #222            | List row body text ("56마디 · 박자 늦음 2회")                          | 26:11868                            |
| 5   | Regular (400) | 12px | 1.5         | #6b6b6b         | Subtitle / caption ("운명 교향곡 · 플루트 1st")                        | 26:11785                            |
| 6   | Regular (400) | 12px | normal      | #222            | Button label                                                           | 26:11870                            |
| 7   | Regular (400) | 11px | 1.5         | #222 or #6b6b6b | Chip label, legend (#222); card caption, list header caption (#6b6b6b) | 26:11776, 26:11824, 26:11791, 52:22 |
| 8   | Regular (400) | 10px | 1.5         | #222            | Sidebar navigation label                                               | 26:11753                            |
| 9   | Bold (700)    | 10px | 1.5         | #222            | Active sidebar navigation label                                        | 26:11762                            |

## Shape and effects

- Corner radii: `rounded-[3px]` on status chips (26:11775), buttons (26:11869) and navigation items (26:11751). Result cards (26:11788), the service frame and the coverage bar have no radius (sharp corners). Node 26:11813 is a rounded-rectangle type in the metadata, but the code shows no radius class.
- Stroke widths: 1px solid everywhere (`border`, `border-r`, `border-b`, `border-t`). Full borders appear on the service frame (#999), chips, cards and buttons (#c5c5c5). One-sided strokes: sidebar right edge, top bar bottom, problem-segment top dividers (#c5c5c5).
- Shadows / effects: none in the code. None are visible in the screenshot (eyeballed).
- Spacing rhythm (verbatim):
  - Content padding `p-[28px]`, section gap `gap-[24px]`
  - Card padding `p-[16px]`, card inner gap `gap-[12px]`, card-to-card gap `gap-[12px]`
  - Section heading to content gap `gap-[10px]`
  - Chip gap `gap-[8px]`, chip padding `px-[9px]`, chip height 26px
  - Button 156 x 32 with `px-[9px]`
  - Sidebar `px-[8px] py-[16px]`, sidebar gap `gap-[18px]`, nav item gap `gap-[8px]`, nav item inner gap `gap-[5px]`, nav item 48 x 61
  - Top bar height 56px with `px-[22px]`
  - Legend gap `gap-[30px]`
  - Problem segment row height 64px
- Sizes: sidebar width 64, workspace width 756, content column width 700, result card 344 x 128, coverage bar height 22.

## Screenshot notes

The screenshot came from the `get_design_context` response, rendered at 711 x 1024. All observations in this section are eyeballed.

- A white app frame with a thin gray outline sits on a very light gray canvas.
- The left sidebar is light gray. Navigation items are circle icons with small Korean labels. The active item, "기록", has a gray rounded tile behind it and a filled dark circle. "설정" is pinned to the bottom.
- The top bar shows a bold title, with a thin divider below it.
- A row of five small outlined gray chips (18분, 37–95마디, BPM 108, 엄격도 보통, 악보 v3) is followed by a gray caption line.
- Two equal outlined white cards contain a small bold label, a large bold percentage and a gray caption.
- The coverage bar is a horizontal stacked bar: a solid dark gray segment for 70%, a light gray diagonal hatch for 20%, and a white segment with a dotted line for 10%. A text legend with ■ ▨ ··· glyphs sits below it.
- The section "문제 마디 모아보기" has a caption and an outlined white button on the right.
- The section "문제 구간" shows two rows separated by thin gray rules, each with an outlined button.
- The bottom half of the frame is empty white space.
- The style is monochrome and wireframe-like, with no brand color and no shadows.

## Gaps / errors

- No variables or styles exist on the root or on the two sampled nodes (26:11746, 26:11788). All values are hardcoded.
- SVG fill and stroke values for the coverage segments (26:11814, 26:11816) and navigation icons were not returned. Only eyeballed descriptions are recorded.
- The root frame's own background fill is not present in the code output. Only an eyeballed value is recorded.
- The hidden child 26:11733 (External screen switcher) was not rendered by `get_design_context`. Its styles and tab label texts are unknown.
- The server's instructions mention `create_session` before file tools. It was not called because only the four listed read tools were permitted in this run. All four calls succeeded without it.
- No PNG was saved because Bash is not available and the screenshot bytes could not be written.
- Asset URLs from `get_design_context` are temporary and were not downloaded.
