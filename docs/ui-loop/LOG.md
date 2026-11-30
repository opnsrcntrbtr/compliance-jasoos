# UI loop log

## Phase 0 (30 Nov 2026), before pass 1
- Branch `feat/ui-polish` from `main` at 5312beb. Tests 190/190, build passes.
- Lighthouse 12, home page, local build, production API blocked, median of 3:
  mobile performance 96, accessibility 100, best practices 100, SEO 100, LCP 2.73 s, CLS 0.000;
  desktop 100 / 100 / 100 / 100, LCP 0.63 s, CLS 0.000. One saved run confirmed the real home screen rendered (280 elements, city map).
- Screenshots: `baseline/` (not committed). Taken with reduced motion and no on-device AI. The share slides in baseline `debrief-full` shots are blank only because they load lazily.
- Added dev dependency `playwright-core` 1.56.1 (drives the installed Chrome).
- Not checked: screen reader, real phone, live on-device AI.

## Pass 1: tokens
- Added DESIGN.md tokens to `:root`. Nine control rules (ghost button, witness tabs, chips, inputs, selects, share text, choice cards) now use `--line-strong` (3.38:1 on raised, calculated). Decorative dividers unchanged. Other new tokens are defined for later passes; existing rules not yet moved onto them.
- Tests 190/190, build passes. Lighthouse unchanged: mobile 96 / a11y 100 / LCP 2.73 s; desktop 100 / 100.
- Screenshots: `shots/pass-01/` (case-chat 1280 reviewed). Overflow/page-error check: only the known league heading issue (item 19).

## Pass 2: screens no longer wait for the on-device AI check
- `nanoAvailability` waits at most 2 s, then returns the last answer, or `checking`. The timeout is not cached; one check runs at a time and its late answer is used by the next call. New home status line for `checking`.
- Test first: `tests/nano-availability.test.ts` (3 of 4 failed before the change). Now 194/194; build passes.
- Headless Chrome with its own Prompt API left in: home, case and settings each drew in about 2.3 s (the case screen stayed on "Loading" before).
- Lighthouse unchanged: mobile 96 / a11y 100 / LCP 2.73 s; desktop 100 / 100.
- Not checked: a real Gemini Nano model; the witness eval (`evals/`), which would now report "not available" if its first check takes over 2 s.

## Pass 3: phone case header
- At 700 px and below: arrow-only back button (accessible name stays "Case files", 44 px), answer mode beside the case number, title and firm line at full width, strikes in the score box's top-right corner.
- Height at 320 wide: 341 px before, 167 px after on all seven cases (390 wide: 152 to 167; 700 wide: 130). Measured in headless Chrome.
- Tests 194/194, build passes. Lighthouse unchanged (96 / 100; a11y 100). Overflow check clean apart from the known league heading.
- Screenshots: `shots/pass-03/`. Seen: witness tabs still wrap to two rows on phones (item 5).
- Not checked: a real phone, screen reader.

## Pass 4: desktop header and score meter
- 1280 px and wider: score box is no longer capped at 430 px, chips stay on one row. 701 to 1279 px: the score takes its own slim one-line row. Visible "Accusations left" label above the strike dots (hidden at 700 and below, where the dots keep their accessible name; the dots now have `role="img"` so that name is announced).
- Measured in headless Chrome, all seven cases, with two hints and one wrong accusation (five chips): at 1280 one chip row everywhere, header 129 to 155 px (case 1 title wraps to two lines in that worst case). At 1101, where a first try squeezed titles to three lines and 305 px, now 151 px. At 701 one case wraps to two chip rows. Phone header still 167 px at 320.
- Tests 194/194, build passes. Lighthouse unchanged (96 / 100; a11y 100). Overflow check clean apart from the known league heading.
- Screenshots: `shots/pass-04/`. Not checked: screen reader.

## Pass 5: witness pane
- Tabs on one row (equal widths); smaller witness strip; tighter question chips, capped at 148 px (92 px on short desktops) with their own scroll; transcript minimum 220 px at 701 to 1100 px and 240 px on phones.
- Transcript share of the pane, lowest case (headless Chrome): 1280x800 39% before, 56% after; with Listen on 32% to 50%; 1280x650 24% to 47%. Phone 120 px to 240 px (43 to 46%). Tablet 800: 120 px to 220 px.
- Arrow keys, Home and End move between tabs and keep focus (800 and 320). Newest reply is in view after each question. No tab label clipped on any case. With today's cases the chip cap is not reached at 1280x800.
- Tests 194/194, build passes. Lighthouse unchanged (96 / 100; a11y 100). Screenshots: `shots/pass-05/`.
- Found, older than this loop: the case page scrolls 52 px at 1280x800 (added to item 10).

## Pass 6: evidence board surface
- Static grain (inline SVG `feTurbulence` in a CSS data URI), warm lamp glow from the top, darker edges; proof slot given its own backing.
- Contrast on the lightest bare-board pixel (sampled with cards hidden, 1280x800): paper 9.18:1, saffron 5.45:1, paper-quiet 4.61:1. A stronger first glow gave paper-quiet 4.44:1 and was reduced.
- No requests outside the preview server apart from the already-blocked API.
- Tests 194/194, build passes. Lighthouse unchanged (96 / 100; a11y 100; run before the final small glow reduction). Screenshots: `shots/pass-06/`.
- Marked needs you: texture strength is a taste call.

## Pass 7: evidence cards
- Paper grain on all four paper styles; square paper corners; rows level with the pin button at the bottom; empty circle mark removed (it was decoration on one style only and read as a radio button).
- Pinned state: red pin, "Pinned" stamp (hidden from screen readers, which already get the button's pressed state), red edge, filled button. White on stamp red 7.44:1; stamp red on manila 5.89:1 (calculated).
- Tests 194/194, build passes. Lighthouse unchanged (96 / 100; a11y 100). Screenshots: `shots/pass-07/`.

## Pass 8: proof tray and strings
- Tray is sticky at the bottom of the board (above the tab bar on phones) and says how many cards are pinned. At 1100 px and below the board no longer acts as its own scroll box, so the tray can stick to the screen.
- Strings are now measured in the board's scrolled coordinates and redrawn on board and page scroll. Before, their layer was only as tall as the visible board and scrolled with the content.
- Test first: `tests/proof-tray.test.ts`. 196/196, build passes.
- Headless Chrome at 1280, 800 and 320, four cards pinned, before and after scrolling: tray in view, string ends 0 px from tray and pins; no page errors.
- Lighthouse unchanged (96 / 100; a11y 100). Screenshots: `shots/pass-08/` (motion on). Not checked: how smooth redraw feels on a real phone.

## Pass 9: board status line
- Line above the cards: how many pieces of evidence are found and what to do next. The board is never empty (every case starts with two exhibits), so no separate empty state was needed.
- Test first: `tests/board-status.test.ts`. 198/198, build passes. Lighthouse unchanged (96 / 100; a11y 100). Screenshots: `shots/pass-09/`.
- The line is not a live region; the existing "New evidence found" announcement covers changes.
- Marked needs you: showing the total is a game-design choice.

## Pass 10: accusation bar and page fit
- Labelled steps "1. Who is accountable" and "2. Which rule was broken" with new placeholders; a status line says what is missing, tied to Accuse with `aria-describedby`; disabled Accuse is a readable dashed button; wrong-accusation feedback is a boxed note.
- Page scroll: at 1101 px wide and 780 px tall or more, the case fits the window and panes scroll inside it (page scroll 0 at 1280x800; it was 52 px). A first try at 600 px tall cut off the question box by up to 114 px, so shorter windows keep page scrolling, as before.
- Transcript share of the witness pane at 1280x800: 45 to 57% (lowest case 45%); with Listen on 38 to 50%. These replace pass 5's figures, which were measured while the page overflowed.
- Hidden live region pinned to the top corner (it added 1 px of scroll).
- Test first: `tests/accuse-status.test.ts`. 201/201, build passes. Tab order: who, rule, Accuse. Lighthouse unchanged (96 / 100; a11y 100). Not checked: screen reader.

## Pass 11: case file and rule book
- The brief sits in a manila folder with a "Case file" tab; each rule is a manila index card with a red top edge; lines capped at 65 to 70 characters. Listen buttons, source links, focus rings and quiet text restyled for paper. Hint button and rule-book heading stay on the desk.
- Rule text unchanged: `rules/rules.json` checksum same before and after; no changes under `rules/` or `cases/`.
- Lowest computed text contrast across the folder and open rule cards on all seven cases (225 elements, against a darkened paper to allow for grain): 5.51:1.
- Tests 201/201, build passes. Lighthouse unchanged (96 / 100; a11y 100). Fit check from pass 10: nothing clipped. Screenshots: `shots/pass-11/`.

## Pass 12: home order
- Order is now intro, start/case of the week, case files, profile card, footer. Leaderboard, Profile and Settings are a nav row under the intro. AI status is a quiet line instead of a box. Less top space. The static header text in `index.html` is unchanged; its shared classes get the same new styles.
- "Case files" heading, distance from top (headless Chrome): 1280 wide 909 to 675 px (964 to 727 with the AI download button); 390 wide 1454 to 1079; 320 wide 1708 to 1281. Start button: 562 to 535 at 1280, 885 to 798 at 320. First case card: 1532 to 1298 at 1280 (the map still sits above the cards, item 13).
- Tests 201/201, build passes. Lighthouse unchanged: mobile 96, LCP 2.73 s, CLS 0.000 (measured before a final profile button wrapping fix). Screenshots: `shots/pass-12/`.
- Marked needs you: rank and sign-in are less prominent.

## Pass 13: case folders and map
- Cards are folders with a tab, level within each row, with a status stamp: Open (saffron), Solved with points (teal), Closed unsolved (red); each state is also in words. The city map moved below the cards into a native `<details>`: open above 700 px, closed on phones.
- First case folder from the top: 1280 wide 1298 to 818 px; 320 wide 1737 to 1459.
- Keyboard (Tab only): all 7 folders at 1280 and 320; all 7 map spots at 1280; on phones the map opens with Enter. No page errors.
- Tests 201/201, build passes. Lighthouse unchanged (96 / 100; a11y 100). Screenshots: `shots/pass-13/`. Not checked: screen reader.

## Pass 14: tour card placement
- New `src/ui/place.ts`: below, above, right, then left of the panel, first side where the whole card fits; otherwise the bottom of the screen. The card's real size is measured.
- Also fixed, older than this loop: the tour measured a panel before scrolling to it, so on scrolling layouts the ring and card used the old position.
- Tests first: `tests/coach-place.test.ts`; two off-screen cases were added after the browser showed the card off screen at 800 wide, and failed before that fix. 210/210, build passes.
- All five steps in headless Chrome: 0% of the panel covered at 1280, 1101 and 1440; at 800 only step 1 (15%); at 320 step 2 (37%, the panel fills the screen), steps 1 and 3 centred because their panel is on another tab. Ring 0 px off wherever shown; card never off screen.
- Lighthouse unchanged (96 / 100; a11y 100). Screenshots: `shots/pass-14/`.

## Pass 15: results screen hierarchy
- Order unchanged. Verdict block with a larger stamp and lamp glow; the three proof columns are panels with coloured top edges (each also headed in words); the take-away stands alone and centred; the rule card matches the case-screen paper; the score starts its own section.
- Checked at 320 with motion on, on the unsolved path: heading takes focus, the file stays hidden until Compare or Skip, focus then moves to "Your proof and the file"; no sideways scroll. Solved path covered by the screenshot script.
- Tests 210/210, build passes. Lighthouse unchanged (96 / 100; a11y 100). Screenshots: `shots/pass-15/`.

## Pass 16: score receipt and badge seals
- Score breakdown is a manila receipt with a torn lower edge; plus and minus keep their signs as well as colour.
- `badgeSeal()` in `art.ts` draws a filled scalloped seal when earned and a dashed ring with an outline star when locked, replacing the star characters on the results and profile screens. Locked badges are no longer faded to 60%; they have a dashed border and a hidden "Not earned yet" for screen readers. No new points or badges.
- Played case 1 at 320 with a hint and one wrong accusation: receipt shows 100, -25, -10, +5, +5, 75 of 110; 1 earned and 5 locked seals on the profile; no page errors.
- Tests 210/210, build passes. Lighthouse unchanged (96 / 100; a11y 100). Screenshots: `shots/pass-16/`.

## Pass 17: share panel
- Six dashed slide shapes hold the space until the carousel is drawn; previews no longer lazy-load (they are generated on the device, so nothing was saved by delaying them). One filled button in the panel (post directly); step buttons and numbers are outlines. Text boxes size to their text (`field-sizing`, capped at 22em, so the long post still scrolls on a phone).
- Share output unchanged: the functions that build the post text, comment, slides, image and PDF were not edited.
- Headless Chrome at 320: 6 of 6 previews loaded, no placeholders left, first comment fully visible, no sideways scroll, no page errors.
- Tests 210/210, build passes. Lighthouse unchanged (96 / 100; a11y 100). Screenshots: `shots/pass-17/`.

## Pass 18: settings
- The five settings checkboxes (already `role="switch"`) are drawn as switches; on and off differ by knob position as well as colour; disabled has a dashed edge. With forced colours (high contrast) the browser's own controls and focus outline are used. The knob slides only when motion is allowed and the in-game switch is on.
- Page headings that receive focus after navigation (all screens) show an underline instead of a box around the full width.
- Buttons in setting rows no longer wrap onto several lines on narrow phones.
- At 320: five switches found by role, Space toggles and saves, 2 px focus ring, heading underline after keyboard navigation, no sideways scroll, no page errors.
- Tests 210/210, build passes. Lighthouse unchanged (96 / 100; a11y 100). Screenshots: `shots/pass-18/`. Not checked: forced-colours mode itself, screen reader.

## Pass 19: secondary pages
- League page: a heading and a way back while loading and on error; the error no longer claims "not found" when the server cannot be reached, and has a Try again button. Profile sections spaced apart; one corner radius on list rows.
- Failing check before the change: the screenshot script reported "no heading" for the league page. After it, the script reports no problems on any screen at 320 and 1280.
- Tests 210/210, build passes. Lighthouse unchanged (96 / 100; a11y 100). Screenshots: `shots/pass-19-before/`, `shots/pass-19/`.
- Not seen: signed-in account, joined league, populated leaderboard (production server is blocked by the script on purpose).

## Pass 20: whole-game pass
- Accusation bar: status wraps beside Accuse; at 1280 the button stays on one row on all seven cases (one case still wraps at 1101). Transcript share at 1280x800 now 50 to 60%; with Listen on 44 to 54% (one case 1 point under the 45% target).
- Accessibility audit of inner pages found the case screen at 99 on desktop (older than this loop: `article` with `role="listitem"`); evidence cards are now `div`. Lighthouse accessibility, mobile and desktop, in each page's starting state: case, settings, profile, leaderboard 100.
- Motion: no running animations or transitions with reduced motion or with the in-game switch off, sampled through tour, case, results and settings; they run when allowed.
- Full screenshot run at 320, 768 and 1280: every screen rendered, no sideways scroll, no page errors.
- Final: 210/210 tests (190 before the loop), build passes. Home page Lighthouse, median of 3: mobile 96 / 100 / 100 / 100, LCP 2.73 s, CLS 0.000; desktop 100 all four. Same as baseline; mobile LCP is still above 2.5 s.
- No changes under `rules/`, `cases/`, `src/engine/`, `server/`, `evals/`, `public/` or `index.html`. Nothing pushed or deployed. Service-worker cache not bumped (release step).
- Not checked: real phone, screen reader, live on-device AI, forced-colours mode, signed-in LinkedIn and league views.

## Pass 20, after review
- Found: saffron `#9a4d06` text on grained paper is 4.41:1 (below 4.5). Lighthouse does not judge text over background images, so its 100 scores never covered the textured paper. New `--saffron-paper` `#7a3f0a` (5.96:1) for the folder case number, the "Open" stamp and the rule card label.
- Audit of 117 text elements on paper (home folders, evidence cards before and after pinning, case file, open rules, rule card, receipt), against a darkened paper colour: none below 4.5:1; lowest 5.37:1.
- `evals/witness-eval.ts` waits through `checking` (about 30 s) instead of reporting "not available" after 2 s. Typecheck passes; the eval was not run against a model. This replaces the earlier note that `evals/` was unchanged.
- Tests 210/210, build and Lighthouse re-run. `shots/final/` updated for home and results.
