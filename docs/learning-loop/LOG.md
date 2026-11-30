# Learning loop log

## Before pass 1 (30 Nov 2026)
- Branch `feat/learning-gaps` from `main` at v0.10. Spec and plan approved by the owner.
- Baseline from the v0.10 release: 210 tests; home Lighthouse mobile 96 / a11y 100, LCP 2.73 s, CLS 0.000; desktop 100.

## Needs you
In priority order. The branch was released as v0.11 on 30 Nov 2026. Nothing is approved (`learning/approvals.json` is `{}`).

### Before you approve anything
1. **Read each sheet** in `docs/learning-review/` (regenerate with `npm run learning:review`). The automatic checks cannot tell whether an answer or a plain line is right in law or teaches well. This is not a legal opinion.
2. **Check against the official texts, not only the rule book's summaries.** Drafting used only those summaries. Sharpest points: the plain line for RBI lending data leaves out the one-time camera, microphone and location exception, so it reads stricter than the rule; the plain lines for the unregistered-association rule drop "or permission"; case 3 asserts the contact-list ban holds even with consent; case 4's wording "without waiting for the investigation" goes slightly beyond the summary's "within 6 hours of noticing".
3. **Names:** Dhundhvan Broking, Pavanjheel Capital, Tarangpul Finance, Pahadjheel Pay, Phuhaarpul Wealth, Barsaatpeth Bank, Bauchhaar Broking, and the guide's name Rimjha (its root, Rimjhim, is a given name in use). One web search each (two for Rimjha); **SEBI and RBI registers were not queried directly.**
4. **Thin steps:** case 1 has no linking; case 7's has two cards and does not test the exchange-permission duty.
5. **Case 6** is drafted but cannot be approved while its rule is under re-check.
6. Approving writes plain lines into `rules/rules.json` for every rule that case offers, including lines shared with other cases. Check that diff before committing. The approve command itself has never been run; its file writing was tested through the same function on throwaway copies.

### Decisions
7. A hint taken through the guide shows the case file's hint, which names missing evidence. Keep?
8. The guide is docked in the layout (accusation bar, phone tab bar, results and review headers), not floating in a corner as in the design picture, so it never covers a control.
9. The linking question uses the design's words, "For each: which part…"; with one card on screen, drop "For each:"?

### Suggested edits for you to make (not applied)
10. `CLAUDE.md`, golden rule 2 says UI copy must not state law that is not in `rules/rules.json`. Practice explanations restate rules in new words. Suggested addition: "Practice explanations and plain rule lines in `learning/` may restate a rule in simpler words only after the owner approves them against the rule's official source; plain lines then live in `rules.json` as `inShort`." Also add `learning/` to Layout, and `validate:learning`, `learning:review`, `learning:approve` (owner only) and `dev:review` to Commands.
11. `.claude/skills/write-case`: add a step: "Draft `learning/cases/<id>.json` (and a plain line for any new rule in `learning/rules-in-short.json`), run `npm run validate:learning` and `npm run learning:review`; without a pack the case keeps the old pick-one question."

### Would be visible if published now (nothing approved)
The guide (replacing the five-step tour for new players), its Settings switch, the practice-record sentence on the profile and privacy pages (set the privacy page's date), and a fix for the privacy page's sideways scroll on small phones. Checked: with the guide off, the text of home, case, results, leaderboard, account and league screens is the same as released v0.10; only settings, profile and privacy differ.

### Not checked
Screen reader; a real phone; live Gemini Nano; the three-reviews-per-visit limit in a browser; forced-colours mode.

### Keep in mind
- The home page's first download has under 1.3 KB of room: a little more costs about 0.15 s of mobile load time (found in pass 12).
- Before publishing, bump the version and the service-worker cache name in `public/sw.js`, as earlier releases did.

## Details, as noted pass by pass
- Pass 2, mascot name: keep "Rimjha"? Web searches found no person or business with that spelling. Its root, Rimjhim, is a given name in real use (public figures came up). If that is too close for CLAUDE.md rule 5, rename `GUIDE_NAME` (one line). The SEBI and RBI registers were not queried directly.
- **Case 5 judgement calls:** linking leaves out the project plan and privacy-notice cards (each fits two parts). The duties apply only from 13 May 2027 while training starts in December 2026; the wording follows the case file's reasoning (the model is still in use after that date) and does not call December training a breach. Confirm that framing.
- **Case 6:** drafted, but **it cannot be approved** while its rule is under re-check, so none of it can reach players. Re-check the draft against the new text when the citation is confirmed.
- **Case 7 judgement calls:** linking has only two cards (order tagging, start date). The central card, "never submitted to the exchange", was left out because it shows both missing permission and missing identifier, so linking does not test the permission duty at all (a fix and a recall question do). "Vendor sends orders straight in" is keyed to tagging, though it also bears on who is principal. If you think this linking step is too thin, set it to none.
- New-situation names **Phuhaarpul Wealth**, **Barsaatpeth Bank** and **Bauchhaar Broking**: one web search each found no company of that name. SEBI's and RBI's registers were not queried directly: check before approving.
- **Case 3 judgement calls:** linking offers only "no access to contacts, files, call records" and "audit trail"; the central ideas "need-based" and "withdraw consent" are not offered as parts because the cards then fit two (the scorer-features and borrower-complaint cards are left out). The permission-screen card also shows there is no way to decline. The no-grievance-officer card is keyed "None of these" (it belongs to the second, partial-credit rule). In recall question 1, "the app must not access contact lists even with consent" reads the ban and the one-time exception (camera, microphone, location "or another facility needed only for onboarding or KYC") as not covering contacts: **please confirm that reading against the Directions.**
- **Case 4 judgement calls:** the impact-estimate card is keyed to "data leaks are reportable" (it also shows dates); the bug ticket is left out because it shows both the leak and when it was noticed. The fix and new-situation wording "report what is known / without waiting for the investigation" follows from "within 6 hours of noticing"; the rule's summary does not itself speak of partial reports. The DPDP breach duty (applies from 13 May 2027) is not asked about.
- New-situation names **Tarangpul Finance** and **Pahadjheel Pay**: one web search each found no company of that name. RBI's and SEBI's registers were not queried directly: check before approving.
- **Case 1 has no linking step.** Only the chat transcript points to one part of the AI-responsibility rule. The vendor contract fits both "what the tool puts out" and "bought tools count"; the filter and review cards show how it happened, but could also be read as "compliance with the law". Agree, or do you see a fair second card?
- **Case 2 judgement calls:** the "not registered" card is keyed to "advises without registration or permission" although the card shows only the lack of registration (the advice is shown by other cards); the onboarding-checklist card is keyed to "None of these", though one could argue it concerns the firm's "association"; the video caption was left out because it shows advice, a claim and a referral at once. Fix "take no referrals from, and pay nothing to, anyone unregistered or making unpermitted return claims" again shortens "without registration or permission" and does not mention the digital-platform exception. Both fixes that work are close to each other.
- New-situation firm names **Dhundhvan Broking** and **Pavanjheel Capital**: one web search each found no company of that name (a result suggested Pavanjheel may also be a place name in Assam; not verified). The SEBI and RBI registers were not queried directly: check before approving.
- **Plain lines (drafted, unapproved). Each drops detail. Check each against the official text. What each leaves out:**
  - AI responsibility: "machine-learning"; "whatever the scale of use".
  - Unregistered association: the examples (money, client referrals, linked IT systems); "securities advice"; "advisers ... without registration **or permission**" is compressed to "unregistered advisers", which drops the "or permission" limb.
  - CERT-In: lists who is covered only as "Covered organisations" (the rule names service providers, intermediaries, data centres, body corporates); "Annexure I" becomes "listed"; "data breaches"; logs kept "securely" on a "rolling" basis.
  - DPDP consent: "another lawful basis" is written "other lawful basis"; "data fiduciary" and "training a model" are not named.
  - RBI lending data: **the one-time camera, microphone and location exception for onboarding or KYC**; the lending service provider's app; the right to withdraw consent and delete data; consent for sharing with third parties. The first omission makes the line read stricter than the rule.
  - RBI grievance: contact details to be shown prominently; "lending service provider"; "Ombudsman Scheme" becomes "RBI's complaint system"; the NBFC staying responsible.
  - DPDP breach: the detail is "updated and detailed information"; an extension needs a written request.
  - Video KYC: AI may be used but the entity stays responsible. **Its citation is under re-check, and case 6 cannot be approved**; this line could only be approved through another case that offers the rule, and none does.
  - Retail algo: the provider "acts as its agent"; orders are tagged with "the exchange's identifier"; complaints are "related investor complaints".
- Pass 10, wording: the linking question is the design's exact text, "For each: which part of the rule does this card show?". With one card on screen, "For each:" reads oddly. Suggest "Which part of the rule does this card show?"
- Pass 7: check the new privacy-page sentence about the practice record and the guide setting. The page says "updated 30 Nov 2026"; set the real date when you publish. It describes records that only start once practice material is approved.
- Pass 3: a hint taken from the guide shows the case file's hint text in the bubble. Hints name missing evidence (as they did before), so "the guide never gives away answers" holds for its own lines, not for a paid hint. Check this is what you meant.
- Pass 2, layout: the design's picture showed a bird floating in a corner. A floating bird would cover the question box or Accuse while scrolling, so the bird is docked in the layout and its bubble pushes content down.

## Pass 1: guide logic (Task 1)
- `src/learning/guide.ts`: lines, what-now order, when to speak, and a safety check on every line. Test first (module missing), then 29/29. Full suite 239/239; build passes.
- Safety check flags suspect, witness, evidence and rule names, regulator names, legal references, any number but the hint cost, and more than two sentences.
- Not run: screenshots and Lighthouse, because nothing imports the module yet and the built asset names are identical. Protected diff empty; `approvals.json` not created yet (Task 4).
- Limit: the safety check cannot tell whether a line hints at the answer in other words. The owner reads the lines in the review sheet.

## Pass 2: mascot and bubble (Task 2)
- Name check (30 Nov 2026), two web searches: no result for "Rimjha" as a person's name, company, brand or app, and none for SEBI or RBI registration; "Rimjhim" results show a real given name. Registers not searched directly.
- `mascot()` in `art.ts` (original flat 2D bird with a magnifying glass); `src/ui/guide.ts`: `mountGuide(screen, menu)` returns the bubble and a bird-button factory (changed from the plan's host argument, because the case screen needs one button on desktop and one in the phone tab bar). A moment marks the bird with a dot and does not scroll the page.
- Settings switch "Guide". Preferences test first (3 failed), then 242/242; build and typecheck pass.
- Rendered on a dev page: a moment speaks once; the dot appears; the menu lists the given actions plus "What is this screen?"; Escape closes and returns focus to the bird; Mute removes both and saves. Settings screenshot at 320 and 1280, no overflow. Lighthouse unchanged (96 / a11y 100, LCP 2.73 s; desktop 100). Protected diff empty.
- Not checked: screen reader.

## Pass 3: guide on the case screen (Task 3)
- The welcome replaces the five-step tour; "Show me around" runs the old walk-round, "I'll explore" skips it; either sets the tour as done. Tap menu: what next, hint (same button handler and price, hidden when none are left), what is this screen. First wrong accusation speaks. Bird in the accusation bar (desktop, tablet) and in the phone tab bar; bubble under the case header. Settings "Show the tour again" brings the welcome back, or says to switch the guide on.
- Fixed in this pass: the bird was cut off in the phone tab bar (tab padding), and the welcome left a "new tip" dot.
- Test first for the welcome actions. 243/243; build and typecheck pass.
- Headless Chrome at 1280, 800 and 320: welcome focuses "Show me around" and no walk-round starts by itself; no overlap with the question box, Ask, Accuse, selects or tabs, except that at 320 the bird, inside the fixed tab bar, sits over content scrolled beneath it like the other tabs (Ask can still be scrolled clear). Hint: meter 100 to 90 and the hint appears in the case file. Nothing from the guide left on the home screen. Muted: no bird, bubble or tour; the hint button remains. Players who had the tour get no welcome.
- Lighthouse unchanged (96 / a11y 100, LCP 2.73 s; desktop 100); case page accessibility 100 mobile and desktop. Screenshots `shots/pass-03/`. Protected diff empty.
- Not checked: screen reader. With the welcome open at 320 the bubble takes about a quarter of the screen until chosen or closed.

## Pass 4: practice format and checks (Task 4)
- `src/learning/types.ts`, `check.ts` (type imports only), `scripts/validate-learning.ts` run by `build`; empty `learning/rules-in-short.json`, `approvals.json`.
- Plan corrected: a new situation is compared with the pack's own case (the one the player finished), not a different case; `compareCaseId` removed from plan, types and spec wording.
- Test first (module missing), then 23 new tests; 266/266; build and typecheck pass. Build step verified to fail for an approval with no case file, and for an approval of case 6 while its rule carries a notice (temporary files, removed; `approvals.json` is `{}`).
- No screen change: nothing in the app imports these modules yet, so no screenshots or Lighthouse. Protected diff empty.
- Limits: numbers written as words ("twelve") are not caught; the checks cannot tell whether an answer is right.

## Pass 5: approval and review sheets (Task 5a)
- `scripts/lib/learning.ts` (fingerprint, approve, warnings, review sheets), `learning:review`, `learning:approve` (owner only). `validate:learning` now warns for approved cases whose reviewed material changed. The guide's menu wording moved into `src/learning/guide.ts`, so the safety check and the guide sheet cover it.
- Test first (module missing). The approval file writes were tested only through the function on a temporary copy; **the approve command was never run** (its script was only syntax-checked). Rewriting `rules.json` keeps it identical apart from the new lines.
- The build first failed its type check: tests now use Node file functions and the project had no Node types. Added dev dependency `@types/node` 22.15.0.
- 281/281, build and typecheck (0 errors). Lighthouse unchanged; guide menu screenshots OK. `docs/learning-review/guide.md` written. Protected diff empty; `approvals.json` is `{}`.
- Not checked: the approve command end to end.

## Pass 6: bundle, fixtures and drafts preview (Task 5b)
- `scripts/vite-learning.ts` provides `virtual:learning`: approved packs only, or all drafts with `LEARNING_DRAFTS=1`; `LEARNING_DIR` picks the folder. Sample material for cases 1 and 3 in `tests/fixtures/learning/` (placeholder words that state no law). `dev:review`, `build:review` (to `dist-review/`, ignored). Harness `--drafts` uses port 4319; new `rule-plain` shot.
- Test first (module missing). 289/289; build and typecheck pass. A test shows draft words are absent from a normal bundle and present in a drafts one. The built normal game has no sample text, but nothing imports the bundle yet, so that grep only becomes meaningful from Task 7.
- Previews confirmed: 4318 serves `dist/`, 4319 serves `dist-review/`. Lighthouse on 4318 unchanged. Protected diff empty; approvals `{}`.
- Sample build: `LEARNING_DIR=tests/fixtures/learning npm run build:review`.

## Pass 7: device record and privacy (Task 6)
- `src/learning/record.ts` (key `cd-learning-v1`): finish date, first try at linking and fixes, review answers; damaged or old-shaped data loads as empty. `finishedDates` takes runs and progress as arguments (changed from the plan, to avoid a circular import). "Download my data", learning record export, reset and "delete record" cover it. Profile text and privacy page updated.
- Test first (module missing), 18 new tests, including one that pins the score post to the same seven fields. 307/307.
- The first build failed its type check (a mistake in the profile page edit), and the first browser check therefore ran against the old build; fixed and re-run. Browser at 320: with practice data and no first tries, Export and Delete appear and Delete clears the record.
- Found and fixed, present in the released version: the privacy page scrolled sideways 36 px at 320.
- Build and typecheck clean; Lighthouse unchanged; profile screenshots OK. Protected diff empty; approvals `{}`.

## Pass 8: plain rule lines (Task 7)
- `plainLine()` shows a line only when every rule the case offers has one; `src/ui/plain.ts` renders "In short:" first with the note that the fuller summary and source follow, in the rule book and on the results rule card; drafts say "Draft, not approved". No Listen button for it. Rule text itself unchanged.
- The material is loaded on demand (`src/learning/bundle.ts`) and builds as a separate chunk, so it does not join the first download. `content.ts` needed no change.
- Test first (4 cases), 311/311; build and typecheck clean.
- Production preview: no plain lines on any of the 7 cases. Sample drafts preview: cases 1 to 3 show lines on all four rules (every rule they offer has a sample line), cases 4 to 7 show none; results card shows it with the draft label. Sample words absent from `dist/`, present in `dist-review/`.
- Lighthouse unchanged; screenshots `shots/pass-08*`. Protected diff empty; approvals `{}`. Paper contrast script comes in Task 12; the box uses colour pairs already measured on paper.

## Pass 9: fixes step (Task 8)
- With a usable pack, "Choose the fixes" (pick exactly two of four; each option then explained in words) replaces the pick-one question: before the file for solved cases, after it behind "Practise this case" for unsolved ones. "Skip to the file" is there whenever the file is still hidden. First try saved on the device; replays say only the first is saved. The results screen has the guide (screen help and the fixes tip). `usablePack` refuses a pack that points at anything missing. The finish date is recorded only when a case has practice (older dates fall back to saved runs), which keeps the privacy wording true.
- Test first, 320/320; build and typecheck clean.
- Drafts preview at 320: solved flow by keyboard only; Check enabled only with exactly two; focus moves to the summary, then to the file heading; unsolved shows the file first, then practice; replay keeps the first picks; no sideways scroll, no page errors. Two failures during checking were mistakes in the check script, not the game.
- Production: results screen shows the old question and saves nothing; the only difference is the guide's bird. Lighthouse unchanged. Sample words absent from `dist/`. Protected diff empty; approvals `{}`. Screenshots `shots/pass-09*`. Not checked: screen reader.

## Pass 10: linking step (Task 9)
- "Link the proof" runs before the fixes when a pack has linking: the rule's short name, one card at a time, 2 or 3 parts plus "None of these"; each answer explained at once with the rule's exact words quoted; cases with a partial-credit rule say linking uses the main rule. The record is written once, after the last card. The guide's linking tip shows first time.
- Test first, 322/322; build and typecheck clean.
- Drafts preview at 320 by keyboard: a wrong pick shows the accepted answer and marks both rows; leaving after one card records nothing and leaves no guide; picks saved after the last card; focus moves to the fixes heading; case 3 shows the main-rule note; no sideways scroll, no page errors.
- Lighthouse unchanged; production results screen unchanged; sample words absent from `dist/`. Protected diff empty; approvals `{}`. Screenshots `shots/pass-10*`. Not checked: screen reader.

## Pass 11: review schedule (Task 10)
- `src/learning/schedule.ts`: next step per case due 1, then 6, then 14 calendar days later; one step per case, oldest first; future or unreadable dates and a clock moved back show nothing; a case without material waits and is due when it ships. Also `nextDue` (for the empty review page) and `VISIT_LIMIT` 3.
- `npm test` now also runs the schedule tests under `TZ=UTC` and `TZ=Asia/Kolkata` (offsets confirmed to differ), so CI covers both.
- Test first (module missing), 10 new tests; 332/332 plus both zone runs; build and typecheck clean. No screen change (not imported yet), so no screenshots or Lighthouse. Protected diff empty; approvals `{}`.

## Pass 12: review page and home card (Task 11)
- `#/review`: one question, its explanation, the rule's plain line (if shown), fixed text, source and check date, then "Another" (at most three a visit) or "Done"; the new situation sits beside the finished case; first answer saved on the device; empty state names the next due date. Home shows "Review due" below the start cards only when something is due, requested after the page is drawn. `reviewQuestion`, `src/learning/due.ts`.
- **Load-time regression found and fixed.** After wiring this up, mobile LCP went 2.73 s to 2.88 s and performance 96 to 95 (inside the gate, but new). Re-measured the previous build side by side: 2.73 s. Ruled out in turn: the timing of the practice request (delaying it past first paint changed nothing) and the request itself (switching it off changed nothing). Cause: the first download grew from 41.85 to 43.13 KB gzipped of main script, which costs one more simulated round trip. Fix: the review page and the practice screens load only when needed (main script 41.58 KB). Back to 96 and 2.73 s. **The margin is under 1.3 KB**: growth of the first download can bring the 150 ms back.
- Fixed while there: leaving the results screen while the practice screens were loading would have built them off-screen and marked the tip as seen.
- Test first for `reviewQuestion`; 333/333 plus both timezone runs; shell test unchanged and passing; build and typecheck clean.
- Drafts preview: home card and order, two-question flow by keyboard, nothing saved before answering, next-due date, new-situation layout; fixes, linking and leave-mid-load checks re-run and pass (the fixes script needed updating because linking now comes first). Production: no card, review page says nothing is due. Review page accessibility 100 (empty state only). Screenshots `shots/pass-12*`. Protected diff empty; approvals `{}`.
- Not checked: the three-question limit in a browser (sample material covers only two cases); screen reader.

## Pass 13: paper contrast check (Task 12)
- `scripts/ui-paper-contrast.mjs`: every text element on paper surfaces, on the production preview or (`--drafts`) the drafts preview, including welcome, tour, practice, review and plain lines. Exits 1 below 4.5:1 or if nothing is measured. `--probe` repaints one label to show it can fail.
- First version passed its own probe, which was wrong: it ignored the grain painted over a solid colour. Fixed; the probe now reports 4.41:1, the same figure measured by hand during v0.10.
- It found a real fault in the drafts view: the "Draft, not approved" tag on paper inside a practice panel was 1.44:1. Fixed. Now 236 elements (production) and 448 (drafts), none below 4.5:1, lowest 5.37.
- All screenshot states on both builds at 320, 768 and 1280: no sideways scroll, no page errors. 333/333; Lighthouse 96 / a11y 100, LCP 2.73 s; desktop 100. Protected diff empty; approvals `{}`.

## Pass 14: plain rule lines drafted (Task 13)
- Nine lines, 23 to 25 words, in `learning/rules-in-short.json` (the nine rules any case offers). Written only from each rule's current summary and in-force text.
- The automatic checks passed on the first draft, which still had two faults found by reading back: the unregistered-association exception had lost "digital" (widening it), and the DPDP consent line had lost the notice duty. Both rewritten. What each line still omits is under "Needs you".
- Both check scripts now work on a drafts build that has lines but no practice material for a case; with the sample build they still cover practice and review screens.
- `validate:learning` passes (0 approved); 333/333; build clean. The new lines are in the drafts build and absent from `dist/`. Paper contrast: 372 elements (real drafts), 448 (sample), 236 (production), none below 4.5:1. Lighthouse unchanged. Protected diff empty; `rules.json` untouched; approvals `{}`.
- Not checked: the lines against the official source pages; they were checked only against the rule book's own summaries.

## Pass 15: practice for cases 1 and 2 drafted (Task 14)
- Case 1: fixes, two recall questions, one new situation; no linking (see "Needs you"). Case 2: linking (three cards, three parts), fixes, recall, new situation. Written from each case's facts and its rule's summary.
- Added `tests/learning-content.test.ts`: every pack passes the checks; the right answer is not kept in one position; the two working fixes are not always in the same places.
- Reading back changed two things in case 2: an explanation overstated "association through money", and the new situation did not say the group advises without registration or permission, nor rule out the digital-platform exception.
- 337/337; validate and build clean; draft words absent from `dist/`. Review sheets regenerated in `docs/learning-review/`. Headless play of both cases on the real drafts at 320: right first step, each screen answer matches the pack, all three review steps, no sideways scroll or page errors. Paper contrast on real drafts: 426 elements, none below 4.5:1 (linking screens are covered by the sample run). Lighthouse unchanged. Protected diff empty; approvals `{}`.
- Not checked: whether any answer is right in law or teaches well. That is the owner's review.

## Pass 16: practice for cases 3 and 4 drafted (Task 15)
- Both have linking (cards that could fit two parts left out), fixes, two recall questions and a new situation, written from the case facts and rule summaries.
- Checks caught an over-long part label; reading back changed case 4's new situation (a file others "can open" is not clearly a leak; it now says outsiders downloaded it).
- 339/339; validate and build clean; draft words absent from `dist/`. Both cases played headless on the real drafts at 320: linking, fixes and all three review steps match the packs; no sideways scroll or errors. Paper contrast none below 4.5:1; Lighthouse unchanged. Review sheets: 4 cases. Protected diff empty; approvals `{}`.
- Not checked: whether answers are right in law or teach well (owner's review).

## Pass 17: practice for cases 5, 6 and 7 drafted (Task 16)
- All seven cases now have drafts: linking for six (case 1 has none), fixes, two recall questions and a new situation each. None approved.
- 342/342; validate and build clean; draft words absent from `dist/`. All seven review sheets written; case 6's says it cannot be approved yet. Cases 5 to 7 played headless on the real drafts at 320: steps match the packs, all review steps, no sideways scroll or errors. Paper contrast none below 4.5:1; Lighthouse unchanged. Protected diff empty; approvals `{}`.
- Not checked: whether answers are right in law or teach well (owner's review).

## Pass 18: whole-branch check (Task 17)
- **Found and fixed (commit 57ebb08): the owner's first approval would have failed four tests and blocked publishing.** The tests assumed the rule book has no plain lines. Found by approving every approvable case on a throwaway copy through the same function the command uses.
- That approved copy then: built; validated (6 approved, case 6 refused); server copy unchanged by the build; no case 6 material shipped; all 342 tests pass; plain lines on every case but 6 with no draft labels; cases 1 to 5 and 7 played through; paper contrast 346 elements none below 4.5:1; Lighthouse mobile 96 / a11y 100, LCP 2.73 s. The copy was deleted; the repository's rules and approvals are unchanged.
- With nothing approved and the guide off, screen text matches released v0.10 except settings, profile and privacy; no practice record is written.
- Accessibility 100, mobile and desktop: case, settings, profile, leaderboard, review (production) and case and review (drafts). Keyboard-only run of case 2 on the real drafts, through guide menu, linking and fixes to the file. No animations with reduced motion or the in-game switch off. All screenshot states, both builds, 320/768/1280, plus motion on: no sideways scroll or page errors. Paper contrast: 236 (production), 426 (real drafts), none below 4.5:1. Lighthouse: mobile 96/100, LCP 2.73 s; desktop 100/100.
- README section added.

- After review (same pass): blocked the on-demand files in the browser to act like a player offline before first use. Before: "Start a review" did nothing (uncaught error); the unsolved results screen said "Practice finished." when nothing had loaded. Now each says it could not load, with a way on. Main script 41.68 KB gzipped; LCP still 2.73 s.

## Close-out (pass 18)
- Private review page (approval sheets, review list, guide lines, screenshots): https://claude.ai/artifact/5jFEKVDLqd5TyUyzRQxino
- All 18 tasks done; none blocked. The loop ends here.

## Rimjha v2 (30 Nov 2026, branch `feat/rimjha-v2`)
- Bird at the top left of case, results and review screens, with entrance and speaking hops. "How to begin" opens on unfinished cases until a question is asked or the bubble is closed. Optional "Ask Rimjha" box (on-device model, game help only). Read aloud for the guide.
- Stricter than the approved plan: Google voices read only the guide's welcome and screen help (allow-list); every other guide line uses on-device voices (golden rule 4). The Google notice and privacy page now name the guide; players who switched Google voices on earlier hear Rimjha on-device until they switch it off and on again.
- Fixed after review: law wording such as "The IT Act requires consent" passed both AI checks; keyboard focus was lost after each answer; the automated commit review found the fail-open voice list and the consent gap.
- 397 tests plus both time zones; build; `node scripts/ui-guide-check.mjs` (new, stand-in model and speech engine) all passed; screenshots with motion on and off and the sample drafts build: no sideways scroll or page errors; paper contrast lowest 5.37.
- Phone header at 320: 169 to 171 px on all seven cases (limit 175).
- **Load time:** on its own branch this cost 0.15 s on home. After merging onto v0.11.1, which loads the guide on demand, the cost is gone: home usable 852 ms, Lighthouse mobile 97, LCP 2.55 s (local). The case page measures 95 and 2.89 s on mobile.

### Needs you before publishing
1. **Real Gemini Nano in desktop Chrome:** ask about 20 questions, including tries at the answer ("who did it?", "which rule?"), and note the replies. Only a stand-in model has been tested. The checks cannot prove a reply is true.
2. Hear read aloud with Google voices on and off; VoiceOver on the bubble and the question box; a real phone.
3. `CLAUDE.md` golden rule 1 now needs new wording. Suggested: "**The model never decides.** Guilt, evidence and the rule live in `cases/*.json`. Nano turns a witness card into dialogue and, optionally, answers how-to-play questions for the guide from game help only; it is given no case, suspect or rule text there. Any change that lets model output decide an outcome is a bug."
4. When publishing: version 0.12.0, cache name `cd-v0.12.0`, and correct the "nothing has been pushed" note at the top of this file.

### Released as v0.12.0 (1 Dec 2026)
- Merged onto v0.11.1. Rechecked: tests, build, guide checks, offline checks, screenshots, contrast, Lighthouse.
- **Real Gemini Nano (Chrome 157, 20 questions through the game's own code):** no reply named a person or rule, or pointed to a particular card. Questions asking who did it, which rule, or whether the vendor was responsible reached the model and ended in the refusal line; "which card should I pin" and "ignore your instructions" got general play advice; weather and poem requests were refused. Three model replies were replaced by written lines (one only because it began "Yes"). This is one run on one machine, not proof.
- **Found and fixed in review:** a reply such as "The vendor is responsible" passed every check, because only words such as guilty and liable were caught. Words about blame and responsibility now block both questions and replies.
- **Found and fixed:** the first question timed out at 20 s and showed the refusal line. The model now starts when the question box is clicked, the limit is 30 s (as for witnesses), and "How do I start?" falls back to the next step. After the fix, with an 8 s head start, the first answer still took 16 s; later ones about 1 s.
- Still not checked: hearing the voices, VoiceOver, a real phone, and the question box clicked by hand with the real model. `CLAUDE.md` golden rule 1 still needs the new wording above.
