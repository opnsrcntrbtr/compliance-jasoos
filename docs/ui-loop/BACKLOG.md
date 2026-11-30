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
- Item 2: open the game in normal desktop Chrome, with and without Gemini Nano downloaded. Check witnesses are live when it is ready. On a first screen where the check takes over 2 s, that case uses written answers; the next screen picks up the late answer. The new home line "Chrome has not yet said…" is new copy; check the wording. Home does not update that line by itself if the answer arrives while you stay on it.
- Item 6: the board grain and lamp glow are deliberately faint, so that text stays at 4.5:1 or better. Say if you want them stronger (cards would be unaffected; any text placed on the bare board would need its own backing).
- Item 9: the board now shows "Evidence found: N of M". It never says which cards are proof, but it does tell a player when there is nothing left to find, which they could not know before (the total was shown only on the results screen). In cases 3 and 5 every card is proof. Keep it, or drop the total? Also check the wording.
- Item 10: check the new wording (step labels, "Choose a name…", "To accuse: …"). With Read aloud on at 1280x800, the transcript is 38 to 50% of the witness pane, under the 45% target set in item 5, because the case now fits the window instead of overflowing it.
- Item 12: the profile card (rank, codename, progress, New codename, LinkedIn sign-in) is now below the case list; Leaderboard, Profile and Settings moved to a row under the intro. This makes sign-in and rank less visible. Keep, or move the card back up?
- Item 13: the city map now sits below the case folders in a "Cases on the city map" section, open on desktop and closed on phones. Check that you are happy for the map to be less prominent.
- Item 19: check the new league error wording. Left as it was: when the server cannot be reached, the account page says LinkedIn sign-in "is being switched on", and error messages show browser text such as "Failed to fetch". The signed-in and joined-league views were not seen (they need the live server).
- Before publishing: bump the service-worker cache name in `public/sw.js` with the release version, as earlier releases did. The loop did not release anything.
- Play one case end to end on a real phone and in desktop Chrome, and once with a screen reader. None of these was done.
- `src/styles.css`: most passes added an override block at the end, so some older rules are now overridden and not removed. Worth merging before more styling work.
