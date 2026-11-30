# UI loop backlog

One item per pass, top to bottom. Status: `[ ]` open · `[x]` done · `[?]` done, needs you. "Seen" = observed in the baseline screenshots or checks on 30 Nov 2026.

## Foundation
- [x] 1. **Tokens.** Move DESIGN.md colour, type, spacing, radius, shadow and motion tokens into `:root`; give controls `--line-strong` edges. Done: no visual breakage on all screens; control edges at least 3:1.

## Case screen
- [?] 2. **Case renders without waiting for on-device AI.** Seen: `LanguageModel.availability()` stayed pending over 15 s in headless Chrome and the case stayed on "Loading". Not seen in a normal browser. Add a time limit so screens draw with written answers, and a failing test first. The timeout is not cached as the answer: a later "available" still takes effect or is retried. Done: test with a never-resolving fake; case and home render. Then add a normal-Chrome check to "Needs you" and mark `[?]`.
- [x] 3. **Phone header.** Seen: 341 of 700 px at 320 wide. Done: under 175 px, same information reachable, 44 px targets kept.
- [x] 4. **Desktop header and score meter.** Seen: meter chips wrap to two rows; strike circles have no visible label. Done: one tidy row at 1280; "accusations left" readable.
- [x] 5. **Witness pane.** Seen at 1280: three tabs wrap to two rows; chips squeeze the transcript. Done: one tab row; transcript at least 45% of pane height; arrow keys still work.
- [?] 6. **Evidence board surface.** Desk surface with lamp glow and grain; board reads as one surface. Done: text contrast unchanged.
- [x] 7. **Evidence cards.** Paper texture, clearer pinned state with the word "Pinned", consistent card heights, the empty circle mark on cards either given meaning or removed. Done: pinned state clear in greyscale.
- [x] 8. **Pins, string and proof tray.** Seen: at 1280 the proof tray and string end are out of view once cards fill the board. Done: tray and pinned count visible without scrolling the board; string drawn to it.
- [?] 9. **Empty and progress states.** Board start state says what to do; a "found N of M" line (never which are proof; check no spoiler). Done: copy states no law; M is already shown at debrief only, so mark `[?]`.
- [?] 10. **Accusation bar and verdict moment.** Group the three choices as a charge sheet; clearer disabled Accuse (say what is missing); wrong-accusation feedback stands out. Also fix: at 1280x800 the whole case page scrolls by 52 px, because the panes assume a 150 px header plus accusation bar (seen in pass 5). Done: keyboard flow unchanged; no page scroll at 1280x800.
- [x] 11. **Case file and rule book rail.** Folder treatment, readable measure, rule entries as index cards. Done: rule text unchanged byte for byte.

## Home and tour
- [?] 12. **Home hero and order.** Seen: AI status box and profile sit between the player and the cases. Done: start action and case files higher; `tests/shell.test.ts` and `index.html` static header stay in step; mobile LCP not worse.
- [?] 13. **Case folders and map.** Folder tabs and status stamps; reduce the repeat between the map and the card grid. Done: every case reachable by keyboard.
- [x] 14. **Tour card placement.** Seen: at 1280 the step 1 card covers the panel it highlights. Done: card never overlaps the ring when there is room beside it; failing test first for the placement function.

## Debrief and share
- [x] 15. **Debrief hierarchy.** Verdict, lesson, rule and score read in a clear order with section rhythm; the stamp gets its moment. Done: staged flow and focus unchanged.
- [x] 16. **Score tally and badges.** Receipt-style tally, badge seals drawn in SVG (replace the star glyph). Done: no new points or badges.
- [x] 17. **Share panel.** Calmer layout, slide previews with a placeholder while lazy-loading, post text boxes sized to content. Done: share output unchanged.

## Other screens
- [x] 18. **Settings.** Styled switches with native semantics; page heading focus ring that does not look like an input box. Done: keyboard and focus still visible.
- [?] 19. **Profile, leaderboard, account, league.** One panel and table style; offline and error states with a heading and a way back. Seen: league page shows no heading when the server cannot be reached. Done: harness reports no missing heading.

## Finish
- [x] 20. **Whole-game pass.** Also: at 1280 with nothing chosen, the long "To accuse" status pushes the Accuse button onto a second row (seen in pass 14). Compare all screenshots with `baseline/`, fix inconsistencies, check reduced motion and the in-game motion switch, bump the service-worker cache if the repo does that on release, write the "Needs you" list.

## Needs you
In priority order. Released as v0.10 on 30 Nov 2026 with the loop's choices for the decisions below; they stay open for review.

### Decisions that change how the game works or what players see first
1. Item 9: the board shows "Evidence found: N of M". It never says which cards are proof, but players can now tell when nothing is left to find. In cases 3 and 5 every card is proof. Keep the total, or drop it?
2. Item 12: the profile card (rank, codename, progress, LinkedIn sign-in) moved below the case list; Leaderboard, Profile and Settings are a row under the intro. Sign-in and rank are less visible.
3. Item 13: the city map sits below the case folders, open on desktop and closed on phones.
4. Item 2: try normal desktop Chrome with and without Gemini Nano. If the availability check takes over 2 s, that screen uses written answers and the next one picks up the late answer. Home does not refresh its status line by itself. The witness eval (`evals/`) now waits up to about 30 s for a real answer before saying "not available"; it was not run against a real model.

### Wording to check
5. Item 2: "Chrome has not yet said whether its built-in AI is ready…".
6. Item 10: "1. Who is accountable", "2. Which rule was broken", "Choose a name…", "Choose a rule…", "To accuse: …".
7. Item 19: the new league error. Left as before: the account page says sign-in "is being switched on" when the server cannot be reached, and errors show browser text such as "Failed to fetch".

### Taste
8. Item 6: board grain and lamp glow are deliberately faint so text stays at 4.5:1 or better.
9. Item 18: after keyboard navigation the focused page heading is underlined; on "Sign in with LinkedIn" it can look like a link.

### Not yet checked
10. Done for v0.10: service-worker cache name bumped.
11. Play one case on a real phone, in desktop Chrome, and once with a screen reader. None of these was done. Signed-in account, joined league, filled leaderboard and forced-colours mode were not seen.

### Tidy-up
12. `src/styles.css`: most passes added an override block at the end, so some older rules are overridden but still there. Merge before more styling work.
13. With Read aloud on at 1280x800, one case's transcript is 44% of the witness pane (target 45%); at 1101 px one case's accusation bar still wraps.
