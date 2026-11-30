# Learning gaps, simpler rules and a guide (v0.11)

Date: 30 Nov 2026. Status: approved by the owner on 30 Nov 2026.

## Intent
Add four kinds of practice the game lacks (linking evidence to a rule, choosing fixes, recalling earlier cases, using a lesson on new facts), make the rules easier to read, and add a guide who helps a player at the right moments. No claim that players learn more; that has not been tested.

## Goals
1. A player can read each offered rule as one plain sentence, with the fuller text and official source underneath.
2. After a case: a short linking step and a short fixes step.
3. Later: one review question at a time on finished cases, including new situations.
4. A guide who says what to do next, explains the screen and offers hints, without giving away answers.
5. The owner approves new teaching and law wording before players see it.

## Non-goals
Changes to scoring, the accusation, the leaderboard or `server/`. New cases or new law. Anything written or graded by the AI model. Read aloud for new material or the guide. Analytics. Measuring learning. Other languages. Mascot voice, 3D or sprite artwork.

## Anti-goals
- A wrong key or a wrong plain line that reaches players.
- A guide that interrupts, nags, blocks a control, or reveals the culprit, rule or proof.
- Forced quizzes, streaks or any penalty for skipping.

## Approaches
**Timing of practice** (owner chose C): A, all inside the case flow, is seen by everyone but ends when cases run out. B, a separate practice room, leaves cases unchanged but many may never open it. C does linking and fixes after the case and recall later; it is the most work, and players who do not return miss the later half.

**Guide** (owner chose "moments + tap"): tap only is least intrusive but easy to miss; a running walkthrough helps beginners most but takes phone space and can tire others; moments + tap speaks a few times, then waits. A guide voiced by the AI model was ruled out: it could state law or give away answers.

## Constraints
- CLAUDE.md golden rules: the model never decides; players see law only from `rules/rules.json`, with source and check date; coined names; nothing leaves the device.
- No edits to `cases/`, `server/`, or `src/engine/{engine,types,codename,week}.ts` (copied into the leaderboard server). Practice material lives in `learning/`; code in `src/learning/` and `src/ui/`.
- `rules/rules.json` changes only when the owner runs the approve command.
- DESIGN.md governs the look. Lighthouse accessibility 100; no sideways scroll at 320 px; home mobile LCP (2.73 s) must not get worse: material loads lazily and nothing sits above the intro.

## Simpler rules
Rule summaries run 43 to 101 words. Each rule gains an optional `inShort`: one plain sentence, at most 25 words, starting "In short:" on screen. It appears first in the rule book and on the results rule card, followed by "Simplified. The fuller summary and source follow." and then today's summary, dates and source, unchanged.

A case shows plain lines only when **every** rule it offers has one, so a line never singles out the answer.

## After a case
Verdict, then two short steps, then today's results file. "Skip to the file" is always there.
1. **Link the proof.** At most three proof cards, one at a time. For each: "Which part of the rule does this card show?" Choose one of 2 or 3 short parts, or "None of these". Each answer is explained at once. Cards that could fairly fit two parts are left out. A part is a short plain label plus the exact words of the rule summary it stands for (shown after answering).
2. **Choose the fixes.** Replaces today's three-option question. Four options, two that fix the cause and two that do not: "Pick the two that fix the cause." Each is then explained.

With no approved material the screen is exactly today's. First tries are recorded on the device and not scored; the line "Your choice is not saved or sent" becomes "Your first try is saved on this device only." Cases 3 and 7 give partial credit for a second rule; linking uses the main rule and says so. For unsolved cases the file is shown first and both steps are offered after it.

If a case cannot give a fair linking step (fewer than two usable cards or two different parts), it ships with the fixes step only.

## Later: review
When something is due, the home page shows a "Review due" card below the start cards. It opens `#/review`, which shows **one question**, its explanation, the rule's plain line (if shown), fixed text and source, then "Another" or "Done". At most three per visit, oldest first.

| Step | Due | Question |
|---|---|---|
| 1 | 1 day after first finishing the case | Recall question |
| 2 | 6 days after step 1 | New situation, beside the earlier case: "what is the same?" |
| 3 | 14 days after step 2 | Second recall question |

Steps never pile up. Replays do not restart the schedule. Cases finished before this release become due from the first visit after their material ships. Solved and unsolved cases are both scheduled. The spacing is a rule of thumb.

## The guide
**Who.** Rimjha, a small monsoon bird with a magnifying glass (the builder's proposed name, coined from *rimjhim*, drizzle; needs the CLAUDE.md name search before release). An original flat 2D drawing in SVG in `src/ui/art.ts`, with at most small, motion-safe poses.

**Speaks on its own, once each:**
| Moment | What it does |
|---|---|
| First case | Welcome, with "Show me around" (pointing at the panels, reusing today's card placement) or "I'll explore". Replaces the five-step tour |
| First wrong accusation | Says how to use the feedback and the rule book |
| First linking step | Says how linking works |
| First fixes step | Says how choosing fixes works |
| First review due | Says what a review is |

**On tap:** "What do I do now?" (chosen from what the player has done: ask a witness, pin a card, pick a name and rule, and so on; never which one), "What is this screen?", and on the case screen "Take a hint (−10)", the same hint at the same price, which also appears in the case file.

**Behaviour.** Written lines only, two sentences at most. A speech bubble, not a pop-up: it does not take focus except for the first welcome, Escape closes it, and it is announced politely. It never covers inputs, Accuse or the phone tab bar. Settings has "Guide: on/off", also reachable from the bubble ("Mute guide"). Muted, it disappears; the rule-book hint button still works. It appears on case, results and review screens, and on home only when a review is due. The Settings "Show the tour again" button replays the welcome.

**Check:** a test fails if a guide line contains a suspect name, a rule name, a case fact title, a number other than the hint cost, or a legal reference. Its wording is also listed in the review sheet.

## Approval (one per case)
- Drafts live in `learning/rules-in-short.json` and `learning/cases/<case-id>.json` (linking parts and keys, fixes, two recall questions, one new situation, which is compared with that same case).
- `npm run learning:review` writes one sheet per case: every new line and answer beside the rule summary, official source, check date and the case facts used.
- The owner runs `npm run learning:approve -- <case-id>`. It marks the case approved, writes that case's plain lines into `rules/rules.json`, and stores a fingerprint of what was reviewed in `learning/approvals.json`. **No agent or loop runs it or edits those two files.**
- If anything reviewed changes later, the build **warns** and names the case; the material stays live. The owner chose this over automatic expiry, so a rule update must be followed by a look at its warnings.
- One hard block remains: a case whose own rule carries a re-check `notice` (case 6 today) cannot be approved.
- Production builds contain approved material only; drafts are left out, not hidden. `npm run dev:review` shows drafts locally, labelled "Draft, not approved".
- Drafts are committed, so once pushed they are readable on GitHub (owner accepted).

## Build checks (each written to fail first)
Ids resolve. Each linking part's exact words appear in its rule summary. A linking step has 2 or 3 parts and 2 or 3 cards. Fixes are exactly two that work and two that do not. Recall questions and new situations have one right option and a reason on every option. Plain lines are at most 25 words. Drafted text contains no number, regulator name or legal reference missing from the rule's entry or that case's text. A production build contains no draft text. These checks cannot tell whether an answer or a plain line is right.

## Records and privacy
`cd-learning-v1` holds first tries, review answers and due dates; guide settings and "seen" flags go in the existing preferences. All are covered by export and reset, and learning records by "delete learning record". Nothing is added to the score post; a test pins its fields. `public/privacy.html` and the profile text are updated. Scheduling, grading and "what now" are pure functions that take their inputs, including the time.

## How it gets built
A loop on `feat/learning-gaps`, at most 20 passes, one item and one commit each, never pushing.
- **Order:** guide (visible without any approval); checks and approval tooling; records and privacy; plain lines, linking and fixes screens; scheduler and review page; screenshot states; then drafting material, one case per pass; review sheets.
- **Every pass:** tests, build, screenshots at 320 and 1280, Lighthouse, paper-contrast check, and an empty `git diff main -- server/ cases/ rules/ src/engine/{engine,types,codename,week}.ts learning/approvals.json`.
- The last pass always produces the review sheets and a "Needs you" list.

## Left to the builder
Control layout and wording within DESIGN.md, the guide's lines and poses, file organisation in `src/learning/`, ids, and review sheet layout.

## Risks and limits
- The owner's review is the only check that wording and answers are right. It is not a legal opinion.
- A plain sentence drops detail; the fuller text stays beside it.
- Research is from search summaries and the project's earlier report. On-screen agents showed a small average benefit, more for 2D and on-screen text ([Schroeder et al.](https://rex.libraries.wsu.edu/esploro/outputs/journalArticle/How-Effective-are-Pedagogical-Agents-for/99900601056901842); [Castro-Alonso et al.](https://repub.eur.nl/pub/133141)). Reactions to unasked help were mixed ([press report of one study](https://www.mentalfloss.com/article/80539/new-study-investigates-why-we-hate-digital-assistants-clippy); [Georgia Tech](https://faculty.cc.gatech.edu/~stasko/papers/interact03.pdf)). For practice: [case comparison](https://www.lrdc.pitt.edu/Schunn/papers/ContrastingCasesMeta-AlfieriEtAl2013.pdf), [transfer from testing](https://sc-pan.github.io/pdf/PR_2018.pdf), [retrieval practice](https://courseware.epfl.ch/assets/courseware/v1/fdde2f0aa590bf3b1324077a6bf1540c/asset-v1%3AEPFL%2BDEMO%2B2020%2Btype%40asset%2Bblock/Rowland2014-meta-analysis.pdf). No study of linking evidence to rule parts, of plain one-line rule summaries, or of this game was found.

## Rimjha v2 (owner, 30 Nov 2026)
This reverses two non-goals above: a guide written by the AI model, and read aloud for the guide.
- **Placement.** The bird is at the top left of the case, results and review screens, and hops when it speaks (then stops; still when motion is off). On a case not yet finished, "how to begin" opens until the player asks a question or closes it. Players who had the old tour see it too.
- **AI help (optional).** Game help only, in desktop Chrome with Gemini Nano ready and the existing AI setting on. The model gets no case, suspect, solution or rule text. Questions naming a person or firm, or asking about law or guilt, never reach it. Replies are checked and replaced by written lines when a check fails. The checks cannot prove a reply is true.
- **Voices.** Google voices may read only the guide's welcome and screen help (an allow-list). Every other guide line appears or is chosen because of what the player did or typed, so it uses on-device voices (stricter than the approved plan, to keep CLAUDE.md golden rule 4). The Google notice and privacy page now name these lines, and Google reads them only for players who switch the voices on under that wording; earlier consent covers only what it listed.
