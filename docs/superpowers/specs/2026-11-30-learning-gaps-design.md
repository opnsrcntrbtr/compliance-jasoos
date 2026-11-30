# Closing the learning gaps (v0.11)

Date: 30 Nov 2026. Status: awaiting the owner's approval of this document.

## Intent
The game makes a player name a party, a rule and a proof. It does not yet ask them to say which part of the rule each card bears on, to choose among fixes with feedback, to recall earlier cases, or to use a lesson on new facts. This work adds those four, as practice. It makes no claim that players learn more; that has not been tested.

## Goals
1. **Linking.** After a case, the player matches proof cards to parts of the main rule.
2. **Fixes.** The player picks the fixes that would work from a list with plausible ones that would not.
3. **Recall.** Later, the player answers questions on cases they have finished.
4. **New situations.** Later, the player applies an earlier rule to new facts, shown beside the earlier case.
5. The owner approves every piece of new teaching material before players see it.

## Non-goals
Changes to scoring, the accusation, the leaderboard or `server/`. New cases or new law. Grading by the AI model. Read aloud for the new material. Analytics. Measuring learning. Hindi or other languages.

## Anti-goals
- A wrong answer key that passes every test and teaches the wrong rule.
- Forced quizzes, streaks, nagging or any penalty for skipping.
- Draft material reaching players.

## Approaches
| | What | Trade-off |
|---|---|---|
| A | All four inside the case flow | Seen by everyone; longer results screen; review ends when cases run out |
| B | A separate practice room | Cases unchanged; most players may never open it |
| **C (chosen by the owner)** | Linking and fixes right after the case; recall and new situations later from the home page | Each part sits where its timing makes sense; most work; players who do not return miss the later half |

## Constraints
- CLAUDE.md golden rules apply: the model never decides; law is fixed text from `rules/rules.json`; coined names only; nothing leaves the device.
- No edits to `cases/`, `rules/`, `server/`, or `src/engine/{engine,types,codename,week}.ts`. `npm run sync:server` copies these into the leaderboard server. New material lives in `learning/`, new code in `src/learning/` and `src/ui/`.
- Home mobile LCP is 2.73 s already: learning material loads lazily and nothing is placed above the intro text.
- DESIGN.md governs the look. Lighthouse accessibility 100; no sideways scroll at 320 px.

## The player's experience
**Right after a case.** Verdict, then:
1. **Link the proof** (only if the case's pack is approved). Each authored proof card is shown with the rule's parts. The player ticks one or more parts, or "None of these: it shows how it happened, or concerns another duty". After "Check", each card shows the accepted answer and a one-line reason. First try is recorded; no score.
2. **Choose the fixes.** Replaces today's pick-one-of-three step. Five or six options; the player ticks all that would fix the cause. Each then shows whether it works and why.
3. The results file, as today.

One "Skip to the file" is always available. With no approved pack, the screen is exactly today's. When the pack is active, "Not scored. Your choice is not saved or sent." becomes "Not scored. Your first try is saved on this device only."

Against cases with a partial-credit rule (3 and 7), linking is against the main rule, and the screen says so.

**Later.** The home page shows a "Review due" card below the start and case-of-the-week cards, only when something is due. It opens `#/review`: at most three items, one per case, oldest first. Every answer gets the authored explanation, the rule's fixed text and its source link. Schedule per case, each step counted from when the previous one was done:

| Step | Due | Item |
|---|---|---|
| 1 | 1 day after finishing the case | Recall question 1 |
| 2 | 6 days after step 1 | New situation, beside the earlier case, with "what is the same?" |
| 3 | 14 days after step 2 | Recall question 2 |

A late step waits; steps never pile up. The 1, 7, 21 day spacing is a rule of thumb, not a researched optimum for this game.

Builder's calls: the schedule starts at the first time a case is finished, and replays do not restart it or overwrite first tries. A case whose review pack is not approved shows nothing and keeps its place; its first step is due as soon as the pack ships. A case marked "linking not suitable" gets the fixes step only.

## Material and approval
Files:
- `learning/rule-parts.json`: for each main rule, parts `{id, text}`. **`text` must be a word-for-word span of that rule's `summary`.**
- `learning/cases/<case-id>.json`: `after` (links per proof card: accepted part ids or "none", with a reason; fix options with works/does not and why) and `review` (two recall questions, each with one right option and a reason per option; one new situation with its question, options, the earlier case it is compared with and the shared idea).
- `learning/approvals.json`: written only by the approve command.

A **unit** is one case's `after` pack or `review` pack (14 units). `npm run learning:review` writes a review sheet showing each answer beside the rule summary, official source, check date and the case facts it relies on. The owner runs `npm run learning:approve -- <unit>`. This stores a fingerprint of the unit, the rule parts, the rule summary and the facts used. If any of them changes, the approval lapses and the build says so. **No agent or loop runs the approve command or edits `approvals.json`.**

Production builds contain approved units only; drafts are left out of the bundle, not hidden. Local review: `npm run dev:review` includes drafts, with a "Draft, not approved" label on each.

## Build checks (extend validation; each written to fail first)
- Every rule part is a word-for-word span of its rule summary.
- Ids resolve; every proof card has a link entry; a linking pack has at least two different parts in use, otherwise the case is reported "linking not suitable" and ships without it.
- Fixes: at least two that work and two that do not, each with a reason.
- Recall and new situations: exactly one right option; a reason on every option; the compared case exists.
- Drafted text may not contain a number, regulator name or legal reference that is absent from the rule's entry or that case's text. This reuses the idea in `src/ai/guards.ts`. It catches invented specifics, not wrong reasoning.
- No unit may be approved for a rule that carries a re-check `notice`.
- A production build contains no draft text.

## Records and privacy
New key `cd-learning-v1`: first tries for linking and fixes, review answers and due dates. Covered by export, reset and "delete learning record". Never added to the score post; a test pins the posted fields. `public/privacy.html` and the profile text are updated. Review scheduling and checking are pure functions that take the current time.

## Owner decisions (30 Nov 2026)
1. **Unsolved cases:** show the file first, then offer linking and fixes as optional. Review steps are scheduled as for solved cases.
2. **Cases finished before this release:** due from the first visit after their review pack ships, at most three per session.
3. **Case 6** (its rule is under re-check): both its packs may be drafted but not approved until the citation is confirmed; the build enforces this.
4. **Drafts on public GitHub:** accepted. Drafts are committed with the code, labelled unapproved, and kept out of the game.

## How it gets built
A loop on branch `feat/learning-gaps`, at most 20 passes, one item and one commit per pass, never pushing.
- **Feature passes first:** types and checks; approval and draft exclusion; records and privacy; linking screen; fixes screen; scheduler; review page and home card; review sheet; screenshot states (including seeded past dates).
- **Material passes after:** rule parts, then one pack per pass or per small group.
- **Every pass:** tests, build, screenshots at 320 and 1280, Lighthouse, paper-contrast check, and these must be empty: `git diff main -- server/ cases/ rules/ src/engine/{engine,types,codename,week}.ts learning/approvals.json` (approvals stays `{}`).
- The last pass always produces the review sheet and a "Needs you" list, whatever else is open.

## Left to the builder
Component layout and wording of controls (within DESIGN.md), file organisation inside `src/learning/`, id formats, and the review sheet's layout.

## Risks and limits
- Checks cannot tell whether a key is legally right or teaches well. The owner's review is the only such check, and it is not a legal opinion.
- Some rule summaries are short; a case may prove unsuitable for linking.
- New situations need coined firm and person names; each needs the register and web search in CLAUDE.md before approval.
- Research basis is from search summaries, plus the project's earlier report: [case comparison](https://www.lrdc.pitt.edu/Schunn/papers/ContrastingCasesMeta-AlfieriEtAl2013.pdf), [transfer from practice testing](https://sc-pan.github.io/pdf/PR_2018.pdf), [retrieval practice](https://courseware.epfl.ch/assets/courseware/v1/fdde2f0aa590bf3b1324077a6bf1540c/asset-v1%3AEPFL%2BDEMO%2B2020%2Btype%40asset%2Bblock/Rowland2014-meta-analysis.pdf). No study of linking facts to rule parts, or of writing plausible non-fixes, was found. None tested this game.
