# Learning gaps, simpler rules and a guide: implementation plan

> **For agentic workers:** execution method supplied by the owner: a Ralph loop in the current session, one task per pass (prompt at the end of this plan). Use superpowers:test-driven-development inside each task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** a guide mascot, plain one-line rules, linking and fixes after a case, and spaced one-question reviews, with new teaching text hidden until the owner approves it.

**Architecture:** pure logic in `src/learning/`, screens in `src/ui/`. Practice drafts live in `learning/`; a Vite virtual module puts only approved packs into the bundle. Scoring, case files and the leaderboard server are untouched.

**Tech stack:** TypeScript, plain DOM (`src/ui/dom.ts`), Vite 7, Vitest 3, Node 22 `--experimental-strip-types` for scripts.

**Spec:** `docs/superpowers/specs/2026-11-30-learning-gaps-design.md`. Read it with this plan.

## Global constraints
- Never edit `cases/`, `server/`, `src/engine/{engine,types,codename,week}.ts`. `rules/rules.json` and `learning/approvals.json` are written only by the owner running the approve command. **No agent runs it.**
- The AI model writes and grades nothing here. Guide lines and practice text are written in advance.
- `dom.ts` sets text only. No innerHTML, remote assets, analytics or new network calls. Nothing new in the score post.
- Guide lines: at most 2 sentences. Plain line: at most 25 words, shown as `In short: …` then `Simplified. The fuller summary and source follow.`
- A case shows plain lines only when every rule it offers has one.
- Linking: 2 or 3 cards from `solution.proof`, 2 or 3 parts, one answer each (a part or `none`), at least 2 different parts in use; otherwise `link: null`.
- Fixes: exactly 4 options, 2 that fix and 2 that do not.
- Review: one question on screen; at most 3 per visit; 1 day after first finish, then 6 days after step 1, then 14 after step 2.
- Practice copy, exact: `For each: which part of the rule does this card show?` · `None of these` · `Pick the two that fix the cause.` · `Your first try is saved on this device only.` · `Skip to the file` · `Review due` · `Draft, not approved`.
- DESIGN.md governs the look. Lighthouse accessibility 100; no sideways scroll at 320 px; home mobile LCP not above 2.93 s (baseline 2.73 + 0.2); performance not more than 2 below 96/100; motion only behind `prefers-reduced-motion` and `.no-motion`.
- Commits end with the session's attribution lines. Never push.

## Review focus
1. Garbage or old-shaped `cd-learning-v1` in storage: screens draw and treat it as empty (Task 6).
2. An approved pack that points at a fact or rule that no longer exists: the build fails with the case named; the screen never crashes (Task 4).
3. Device clock moved back, or a finish date in the future: no crash, nothing due early, no pile-up (Task 10).
4. Storage blocked, or guide muted: play is never blocked and the welcome does not trap or repeat within a visit (Task 1).
5. Leaving mid-step (route change): no half-recorded first try and no guide bubble left behind (Tasks 3 and 9).

## Files
| File | Job |
|---|---|
| `src/learning/guide.ts` | guide lines, "what now", which moment to show, line safety check (pure) |
| `src/ui/guide.ts`, `src/ui/art.ts` | bubble, tap menu, mute; `mascot()` drawing |
| `src/learning/types.ts`, `check.ts` | practice types; validation (pure) |
| `scripts/validate-learning.ts`, `learning-review.ts`, `learning-approve.ts`, `scripts/lib/learning.ts` | build check, review sheets, owner approval |
| `scripts/vite-learning.ts` | `virtual:learning` module |
| `src/learning/record.ts`, `schedule.ts` | device records; due dates |
| `src/ui/practice.ts` | linking and fixes steps |
| `src/ui/review-page.ts` | `#/review` |
| `learning/rules-in-short.json`, `learning/cases/<case-id>.json`, `learning/approvals.json` (`{}`) | drafts and approvals |

---

### Task 1: Guide logic

**Files:** Create `src/learning/guide.ts`, `tests/guide.test.ts`.
**Produces:**
```ts
export type Moment = 'welcome' | 'wrong' | 'linking' | 'fixes' | 'review';
export type GuideScreen = 'case' | 'results' | 'review' | 'home';
export interface CaseSnapshot { asked: number; pinned: number; culprit: boolean; rule: boolean }
export const GUIDE_NAME = 'Rimjha';
export const MOMENT_LINES: Record<Moment, string>;
export const SCREEN_LINES: Record<GuideScreen, string>;
export const NEXT_LINES: Record<'ask' | 'pin' | 'name' | 'rule' | 'accuse', string>;
export function whatNow(s: CaseSnapshot): keyof typeof NEXT_LINES;
export function shouldSpeak(m: Moment, prefs: { guide: boolean; guideSeen: string[]; tutorialDone: boolean }, shownThisVisit: Set<Moment>): boolean;
export function lineProblems(line: string, cases: Case[], rules: Rule[]): string[];
```
- [x] **Step 1: failing tests.**
```ts
const s = (o: Partial<CaseSnapshot> = {}) => ({ asked: 0, pinned: 0, culprit: false, rule: false, ...o });
expect(whatNow(s())).toBe('ask');
expect(whatNow(s({ asked: 1 }))).toBe('pin');
expect(whatNow(s({ asked: 1, pinned: 1 }))).toBe('name');
expect(whatNow(s({ asked: 1, pinned: 1, culprit: true }))).toBe('rule');
expect(whatNow(s({ asked: 1, pinned: 1, culprit: true, rule: true }))).toBe('accuse');
const p = { guide: true, guideSeen: [], tutorialDone: false };
expect(shouldSpeak('welcome', p, new Set())).toBe(true);
expect(shouldSpeak('welcome', { ...p, tutorialDone: true }, new Set())).toBe(false); // existing players
expect(shouldSpeak('wrong', { ...p, guide: false }, new Set())).toBe(false);
expect(shouldSpeak('wrong', { ...p, guideSeen: ['wrong'] }, new Set())).toBe(false);
expect(shouldSpeak('wrong', p, new Set(['wrong']))).toBe(false); // storage blocked: still once per visit
for (const line of [...Object.values(MOMENT_LINES), ...Object.values(SCREEN_LINES), ...Object.values(NEXT_LINES)]) expect(lineProblems(line, CASES, RULES), line).toEqual([]);
expect(lineProblems(`Ask about ${CASES[0].suspects[0].name}.`, CASES, RULES)).not.toEqual([]);
expect(lineProblems('The SEBI one fits.', CASES, RULES)).not.toEqual([]);
expect(lineProblems('You have 3 tries.', CASES, RULES)).not.toEqual([]);
expect(lineProblems('One. Two. Three.', CASES, RULES)).not.toEqual([]);
```
- [x] **Step 2:** `npx vitest run tests/guide.test.ts` → fails, module missing.
- [x] **Step 3:** implement. `lineProblems` flags, case-insensitively: any suspect name, rule `short` or id, fact title; regulator names and `section|regulation|para <n>`, `Act`; any digit other than `10` (the hint cost); more than 2 sentences. Lines say what to do, never which person, rule or card.
- [x] **Step 4:** tests pass. **Step 5:** commit `guide: lines, next-step logic and a line safety check`.

### Task 2: Mascot and bubble

**Files:** Modify `src/ui/art.ts`, `src/store.ts` (prefs), `src/ui/settings.ts`, `src/styles.css`; create `src/ui/guide.ts`; modify `tests/store.test.ts`.
**Consumes:** Task 1.
- [x] **Step 0: name check, before drawing.** Web-search `Rimjha` as a person's name and as a brand, and search the SEBI and RBI registers (CLAUDE.md rule 5; *Rimjhim* is the root, so check whether it reads as a common given name). Log what was found and put the result under "Needs you". If it fails, coin another name the same way and log it. `GUIDE_NAME` is the only place the name is written; all copy builds from it.
**Produces:**
```ts
export function mascot(pose?: 'idle' | 'talk', size?: number): SVGSVGElement; // art.ts, uses s(); aria-hidden
export interface GuideAction { label: string; run: () => void; primary?: boolean }
export interface GuideHandle { say(line: string, actions?: GuideAction[], opts?: { focus?: boolean }): void; moment(m: Moment, actions?: GuideAction[]): boolean; close(): void; destroy(): void }
export function mountGuide(host: HTMLElement, screen: GuideScreen, menu: () => GuideAction[]): GuideHandle | null; // null when muted
// Prefs gains: guide: boolean (default true); guideSeen: string[] (default [])
```
- [x] **Step 1: failing test** in `tests/store.test.ts`: default prefs have `guide === true` and `guideSeen` equal to `[]`; a saved non-array `guideSeen` loads as `[]`; saved `guide: 'yes'` loads as `true` only when exactly `false` was not saved (`guide` is false only when saved as `false`).
- [x] **Step 2:** run → fails. **Step 3:** implement prefs.
- [x] **Step 4:** draw Rimjha: original flat 2D bird with a magnifying glass, DESIGN.md colours, readable at 44 px. Bubble: `role="status"`, not a dialog, "Mute guide" and "Close" buttons, Escape closes, tap target at least 44 px, fixed bottom-right of its screen, above the phone tab bar, never over `.ask`, `.accuse-bar` controls or `.pane-tabs`. Focus moves only when `opts.focus`.
- [x] **Step 5:** Settings: switch "Guide" with note `${GUIDE_NAME} gives tips at a few moments and when you tap.`
- [x] **Step 6:** `npm test`, `npm run build`, screenshots; commit `guide: Rimjha drawing, speech bubble and setting`.

### Task 3: Guide on the case screen, replacing the tour

**Files:** Modify `src/ui/case.ts`, `src/ui/tutorial.ts`, `src/ui/settings.ts`, `scripts/ui-shots.mjs`; test `tests/guide.test.ts`.
**Consumes:** `mountGuide`, `whatNow`, `placeCard`.
**Produces:** `export function welcomeActions(show: () => void, explore: () => void): { label: string; run: () => void; primary?: boolean }[]` in `src/learning/guide.ts`.
- [x] **Step 1: failing test:** `welcomeActions(show, explore).map(a => a.label)` equals `["Show me around", "I'll explore"]`.
- [x] **Step 2:** implement. Welcome (focus allowed): "Show me around" runs `startTutorial` (kept; same panel steps, card placement and Escape); either choice sets `tutorialDone`. Tap menu: `What do I do now?`, `What is this screen?`, `Take a hint (−10)` which calls the existing hint button's handler (disabled when none are left). First wrong accusation: `moment('wrong')`. `destroy()` on leaving the case, solving, or `hashchange`.
- [x] **Step 3:** Settings "Show the tour again" also removes `welcome` from `guideSeen`; label stays.
- [x] **Step 4:** update the harness: `tutorial` shot waits for the welcome bubble; add shots `guide-menu`. Check in the browser at 320 and 1280 that the closed mascot and open bubble overlap none of: `.ask input`, `.ask .btn`, `.accuse`, `.pane-tabs`; that a hint taken from the menu appears in the case file and lowers the meter by 10; that nothing guide-related remains after returning home.
- [x] **Step 5:** gates; commit `guide: welcome, tips and tap menu on the case screen`.

### Task 4: Practice types and checks

**Files:** Create `src/learning/types.ts`, `src/learning/check.ts`, `scripts/validate-learning.ts`, `learning/rules-in-short.json` (`{}`), `learning/approvals.json` (`{}`), `tests/learning-check.test.ts`; modify `package.json` (`validate:learning`, added to `build`).
`src/learning/check.ts` and `types.ts` use `import type` only, with no runtime imports from `src/`: `validate-learning.ts` runs them under Node type stripping. Cases and rules arrive as arguments.
**Produces:**
```ts
export type PlainRule = Rule & { inShort?: string };
export interface RulePart { id: string; label: string; span: string }
export interface LinkCard { factId: string; answer: string /* part id or 'none' */; why: string }
export interface FixOption { id: string; text: string; fixes: boolean; why: string }
export interface Option { text: string; right: boolean; why: string }
export interface Question { id: string; q: string; options: Option[] }
export interface Scenario extends Question { story: string; same: string } // compared with the pack's own case
export interface CasePack { caseId: string; link: { parts: RulePart[]; cards: LinkCard[] } | null; fixes: FixOption[]; recall: [Question, Question]; scenario: Scenario }
export function packProblems(pack: CasePack, cases: Case[], rules: PlainRule[]): string[];
export function inShortProblems(lines: Record<string, string>, rules: PlainRule[]): string[];
export function inventedSpecifics(text: string, source: string): string[]; // numbers and legal references in text that source lacks
```
- [x] **Step 1: failing tests.** Build one valid pack for case 1 in the test from real facts (`chat-log`, `vendor-contract`) with two parts whose spans are `for the output of those tools` and `built in-house or bought from a third party`; assert `packProblems` is `[]`. Then assert a non-empty result for each single mutation: paraphrased span; 1 part; 4 parts; 4 cards; card not in `solution.proof`; answer naming no part; both cards same answer; unknown factId; unknown caseId; 3 fixes; 3 that fix; empty `why`; question with two right options; a repeated question id; scenario text with `section 43` not in sources. `link: null` is valid. `inShortProblems`: 26 words fails; unknown rule id fails; a line with `within 12 hours` for `certin-6-hours` fails; `within 6 hours` passes.
- [x] **Step 2:** run → fail. **Step 3:** implement. Source text for `inventedSpecifics` = the rule entry (all string fields) plus that case's whole JSON; the scenario is compared with the pack's own case.
- [x] **Step 4:** the script validates every file in `learning/cases/` and the in-short map; exits 1 naming case and problem. **Step 5:** gates; commit `learning: practice format and build checks`.

### Task 5a: Owner approval and review sheets

**Files:** Create `scripts/lib/learning.ts`, `scripts/learning-review.ts`, `scripts/learning-approve.ts`, `tests/learning-approve.test.ts`; modify `package.json` (`learning:review`, `learning:approve`).
**Produces:**
```ts
// scripts/lib/learning.ts
export interface Approvals { [caseId: string]: { on: string; fingerprint: string } }
export function fingerprint(pack: CasePack, c: Case, lines: Record<string, string>, rules: PlainRule[]): string; // sha256 of key-sorted JSON: pack, lines and summaries of c.rules, c.facts, c.debrief
export function approve(caseId: string, input: { pack: CasePack; c: Case; rules: PlainRule[]; lines: Record<string, string>; approvals: Approvals; on: string }): { rules: PlainRule[]; approvals: Approvals }; // pure; throws
export function warnings(approvals: Approvals, current: Record<string, string>): string[];
```
- [x] **Step 1: failing tests:** `approve` throws for case 6 (its rule has `notice`), for a pack with problems, and when any of `c.rules` has no line (existing `inShort` or draft); on success the returned rules carry `inShort` for all of `c.rules`, other fields unchanged, and approvals has the fingerprint; input objects are not mutated. Fingerprint changes when a rule summary or a fact text changes, and not with key order. `warnings` names a case whose fingerprint differs.
- [x] **Step 2–3:** fail, then implement. `learning-approve.ts` refuses without a case id, runs the same validation, writes `rules/rules.json` (2-space JSON, key order kept) and `approvals.json`. First line of its help: `Owner only. Agents and loops must not run this.` Approved cases with a changed fingerprint print a warning in `validate:learning`; exit stays 0.
- [x] **Step 4:** review script writes `docs/learning-review/<case-id>.md`: for every offered rule its plain line beside the full summary, source URL, check date, any notice; every card, answer and reason beside the fact text and part span; every fix, question and scenario with the right answer marked; the guide's lines once in `guide.md`; the approve command at the end. A coined-name reminder for each scenario.
- [x] **Step 5:** gates; commit `learning: owner approval and review sheets`.

### Task 5b: Learning bundle, fixtures and the drafts preview

**Files:** Create `scripts/vite-learning.ts`, `src/vite-learning.d.ts`, `tests/learning-bundle.test.ts`, `tests/fixtures/learning/` (`cases/` with a fixture pack for cases 1 and 3, `rules-in-short.json` with fixture lines for every rule those two offer, `approvals.json` = `{}`); modify `vite.config.ts`, `package.json`, `scripts/ui-shots.mjs`, `.gitignore` (`dist-review/`).
**Produces:**
```ts
// src/learning/types.ts
export interface LearningBundle { packs: Record<string, CasePack & { draft: boolean }>; draftLines: Record<string, string> } // draftLines empty unless drafts
// scripts/vite-learning.ts
export function loadBundle(dir: string, drafts: boolean): LearningBundle; // approved packs only unless drafts; drafts are marked draft:true
export function learningPlugin(): Plugin; // virtual:learning; dir = process.env.LEARNING_DIR ?? 'learning'; drafts = process.env.LEARNING_DRAFTS === '1'
```
Scripts: `dev:review` = `LEARNING_DRAFTS=1 vite`; `build:review` = `LEARNING_DRAFTS=1 vite build --outDir dist-review`; fixtures are used with `LEARNING_DIR=tests/fixtures/learning npm run build:review`. **Never copy a fixture into `learning/`, and never deploy `dist-review/`.**
- [x] **Step 1: failing tests:** fixture packs pass `packProblems`; `loadBundle(fixtures, false)` equals `{ packs: {}, draftLines: {} }`; `loadBundle(fixtures, true)` has both packs with `draft: true`; a temporary folder holding one unapproved pack whose text contains `ZZDRAFTMARKER`: `JSON.stringify(loadBundle(tmp, false))` lacks the marker, `loadBundle(tmp, true)` has it. The label string `Draft, not approved` may exist in code; draft pack text may not.
- [x] **Step 2–4:** implement. **Ports are fixed:** production preview `dist/` on **4318** only; drafts preview `dist-review/` on **4319** only (`npx vite preview --outDir dist-review --port 4319 --strictPort`). The harness takes `--drafts`, which switches its base to `http://localhost:4319/`, and gains a `--only` shot `rule-plain` now; later tasks add their own shots (`fixes-step` in 8, `link-step` in 9, `home-review-due` and `review` in 11), seeding past finish dates in `localStorage`. From Task 13 on, drafts previews are built without `LEARNING_DIR`, and each pass greps `dist/assets` for one real draft sentence after `npm run build` and logs the result.
- [x] **Step 5:** gates; commit `learning: draft-free bundle, fixtures and a local drafts preview`.

### Task 6: Device records and privacy

**Files:** Create `src/learning/record.ts`, `tests/learning-record.test.ts`; modify `src/store.ts`, `src/ui/profile.ts`, `public/privacy.html`.
**Produces:**
```ts
export interface CaseLearning { finishedAt: string; link?: { at: string; picks: Record<string, string> }; fixes?: { at: string; picks: string[] }; steps: { at: string; questionId: string; choice: number }[] }
export interface LearningRecord { v: 1; cases: Record<string, CaseLearning> }
export const loadLearning: () => LearningRecord;
export const markFinished: (caseId: string, now: Date) => void;          // keeps the first date
export const recordLink / recordFixes: (caseId, picks, now) => boolean;   // first try only
export const recordStep: (caseId: string, questionId: string, choice: number, now: Date) => void;
export const finishedDates: () => Record<string, string>; // record, else earliest run, else progress.at
export const deleteLearning: () => void;
```
- [x] **Step 1: failing tests** (same localStorage stub as `tests/store.test.ts`): stored `'{'`, `'[]'`, `'{"v":0}'`, `'{"v":1,"cases":[]}'` each load as `{v:1,cases:{}}`; `markFinished` twice keeps the first; second `recordLink` returns false and keeps picks; a player with only old runs gets a finished date; `exportProgress()` includes `learning`; `resetProgress()` and `deleteLearning()` clear it; **posted fields:** with `fetch` stubbed, `submitScore` sends exactly keys `['attempts','caseId','codename','found','hints','score','v']`.
- [x] **Step 2–3:** key `cd-learning-v1`. Profile "delete learning record" and its export also cover it. Update the privacy row to name linking, fix and review answers and the guide setting.
- [x] **Step 4:** gates; commit `learning: on-device practice record, privacy text`.

### Task 7: Plain rule lines

**Files:** Modify `src/content.ts`, `src/ui/case.ts` (rule book), `src/ui/debrief.ts` (rule card), `src/styles.css`; test `tests/learning-check.test.ts`.
**Produces:** `export function plainLine(c: Case, ruleId: string, rules: PlainRule[], draftLines: Record<string,string>): string | null` in `src/learning/check.ts`.
- [x] **Step 1: failing tests:** null when any of `c.rules` lacks a line; the line when all have one; a draft line counts only when supplied in `draftLines`.
- [x] **Step 2–4:** look at it on the fixture drafts preview (port 4319) and at the production build (4318, unchanged). Render `In short: <line>` first, then `Simplified. The fuller summary and source follow.`; drafts also show `Draft, not approved`. No Listen button for it. `rules.json` text is untouched. Check paper contrast. Commit `learning: plain one-line rules when a whole case has them`.

### Task 8: Fixes step

**Files:** Create `src/ui/practice.ts`, `tests/practice.test.ts`; modify `src/ui/debrief.ts`, `src/styles.css`, `src/learning/check.ts`.
**Produces:** `export function usablePack(c: Case, bundle: LearningBundle): (CasePack & {draft:boolean}) | null` (in `src/learning/check.ts`; null unless every id resolves); `export function fixesResult(fixes: FixOption[], picked: string[]): { id: string; picked: boolean; fixes: boolean; why: string }[]` (same file); `export function fixesStep(pack: CasePack, onChecked: (picked: string[]) => void, onDone: () => void): HTMLElement` (`src/ui/practice.ts`).
- [x] **Step 1: failing tests:** `usablePack` null for missing pack or unknown fact id; the pack otherwise. `fixesResult(pack.fixes, ['a','b'])` returns per option `{id, picked, fixes, why}`.
- [x] **Step 2–4:** with a usable pack, the fixes step replaces the `reflect` form: `Pick the two that fix the cause.`, 4 checkboxes, "Check" enabled at exactly 2, per-option explanation in words (not colour alone), "Continue". Records first try; note reads `Your first try is saved on this device only.` Without a pack the screen is unchanged (assert with the harness screenshot). Solved: before the file. Unsolved: file first, then an optional "Practise this case" button. "Skip to the file" always present. Focus moves to each step's heading. Results screen calls `markFinished`. The results screen mounts its own guide (`mountGuide(root, 'results', menu)` with `What is this screen?`), destroyed on leaving. First time: `guide.moment('fixes')`.
- [x] **Step 5:** verify on the fixture drafts preview (4319) with the new `fixes-step` shot; commit `learning: choose-the-fixes step`.

### Task 9: Linking step

**Files:** Modify `src/ui/practice.ts`, `src/ui/debrief.ts`, `src/styles.css`; test `tests/practice.test.ts`.
**Produces:** `export function linkResult(cards: LinkCard[], picks: Record<string,string>): { factId: string; picked: string; answer: string; ok: boolean; why: string }[]`; `export function linkStep(c: Case, pack: CasePack, rule: PlainRule, onChecked: (picks: Record<string,string>) => void, onDone: () => void): HTMLElement`.
- [x] **Step 1: failing test:** `linkResult` marks ok only on exact id, including `'none'`.
- [x] **Step 2–3:** runs before fixes when `pack.link` is set. One card at a time: fact title and text, `For each: which part of the rule does this card show?`, radios for each part label plus `None of these`; "Check" shows the answer, why, and the part's exact words quoted from the summary; "Next card". `recordLink` is called once, after the last card (leaving midway records nothing). Cases 3 and 7 add `Linking uses the main rule.` First time: `guide.moment('linking')`.
- [x] **Step 4:** on the fixture drafts preview (4319): add the `link-step` shot; keyboard-only run at 320; leave midway and confirm no record. Gates; commit `learning: link the proof to parts of the rule`.

### Task 10: Schedule

**Files:** Create `src/learning/schedule.ts`, `tests/schedule.test.ts`.
**Produces:**
```ts
export interface Due { caseId: string; step: 0 | 1 | 2; dueOn: Date }
export const VISIT_LIMIT = 3;
export function dueItems(record: LearningRecord, finished: Record<string,string>, available: Set<string>, now: Date): Due[]; // oldest first, one per case
```
Run these tests in both zones: add `"test:tz": "TZ=UTC vitest run tests/schedule.test.ts && TZ=Asia/Kolkata vitest run tests/schedule.test.ts"` and call it from `"test"` after `vitest run`, so CI (UTC) and the owner's Mac (IST) both check both. Build test dates with `new Date(y, m, d, h, min)` (local), never from `Z` strings.
- [x] **Step 1: failing tests** with fixed local dates: finished 1 Dec 23:50 → nothing on 1 Dec, step 0 on 2 Dec 00:10 (calendar days); after a step-0 answer on 10 Dec → step 1 on 16 Dec, not 15; after step 1 on 20 Dec → step 2 on 3 Jan; 3 steps done → none; a month late → still one item; case not in `available` → none, and due at once when added; finish date in the future or unparsable → none, no throw; `now` earlier than the last answer → none; two cases → older first.
- [x] **Step 2–4:** implement; gates; commit `learning: review schedule`.

### Task 11: Review page and home card

**Files:** Create `src/ui/review-page.ts`; modify `src/main.ts` (`#/review`), `src/ui/home.ts`, `src/styles.css`, `scripts/ui-shots.mjs`.
Home must load `virtual:learning` with a dynamic `import()` **after** it has rendered, never a static import, or it joins the main chunk and raises the 2.73 s LCP. Check with `npm run build` that pack text is in a separate chunk.
**Consumes:** `dueItems`, `usablePack`, `plainLine`, `recordStep`, `mountGuide`.
**Produces:** `export function reviewQuestion(pack: CasePack, step: 0 | 1 | 2): Question | Scenario` in `src/learning/schedule.ts`; `export async function renderReview(root: HTMLElement, onExit: () => void): Promise<void>`.
- [x] **Step 1: failing test:** `reviewQuestion(pack, step)` returns `recall[0]`, `scenario`, `recall[1]`.
- [x] **Step 2–3:** home card headed `Review due` with the count and a button, placed after the start cards, only when due; the late card must not move the intro (reserve no space above it). Page: one question; scenario shows the story beside the compared case's title and lesson, and after answering `same`; answer explanation, plain line if shown, rule summary, source link, check date; then `Another` (until `VISIT_LIMIT`) or `Done`. Records the first answer. Empty state: says nothing is due and when the next one is. First time: `guide.moment('review')` (home) and screen help.
- [x] **Step 4:** add the `home-review-due` and `review` shots on the drafts preview; gates, `tests/shell.test.ts` unchanged and passing; commit `learning: one-question reviews from the home page`.

### Task 12: Paper contrast check and full-state pass

**Files:** Create `scripts/ui-paper-contrast.mjs` (from the UI loop log's method: every text element on paper surfaces against `rgb(230,218,192)` or its own background; exit 1 below 4.5; `--base` selects 4318 or 4319).
- [x] Run it on both previews; run every harness shot on both; fix what it finds. Commit `learning: paper contrast check`.

### Tasks 13–16: Draft the material
**Files:** `learning/rules-in-short.json`, `learning/cases/<case-id>.json`, one per case.
**Progress:** 13 done (pass 14); 14 done (pass 15); 15 done (pass 16); 16 done (pass 17).
- 13: plain lines for all 9 offered rules. 14: cases 1 and 2. 15: cases 3 and 4. 16: cases 5, 6 and 7 (6 stays unapprovable).
- [x] For each: write only from the rule's `summary` and that case's facts. Where a card could fairly fit two parts, leave it out; if fewer than 2 cards or 2 parts remain, set `link: null` and log why. Non-fixes must be tempting and clearly explained. Scenarios use new coined names (CLAUDE.md rule 5); web-search each and log the result.
- [x] Run `npm run validate:learning`; then read each pack back against the rule text and log every judgement you are unsure of under "Needs you". Never run approve. Commit `learning: draft practice for cases N (unapproved)`.

### Task 17: Review sheets and whole-branch check
- [x] `npm run learning:review`; full screenshots (approved-only and drafts builds); motion on/off; Lighthouse on home plus accessibility on case, settings, profile, leaderboard, review; paper contrast; keyboard-only run of a case with drafts; confirm the production build with `approvals.json` `{}` contains no draft text and differs on screen only by the guide.
- [x] Update README's learning section. Publish a private review page of the sheets and screenshots. Write "Needs you". Commit.

---

## Loop prompt (`docs/learning-loop/PROMPT.md`)

```
Build docs/superpowers/plans/2026-11-30-learning-gaps.md on branch feat/learning-gaps. One task per pass.

1. Orient: read the plan's Global constraints, Review focus and the first task with an unticked box; the last entry of docs/learning-loop/LOG.md; git log --oneline -5. Tree must be clean. On iteration 20, or when LOG.md already has 19 passes, do Task 17 whatever else is open.
2. Test first (superpowers:test-driven-development). Systematic debugging for any surprise.
3. Verify and read the output: npm test; npm run build; preview on 4318; node scripts/ui-shots.mjs docs/learning-loop/shots/pass-NN --widths=320,1280 --only=<changed>; look at those images against DESIGN.md; node scripts/ui-lighthouse.mjs (gates in Global constraints); paper contrast once Task 12 exists.
   Port 4318 serves only the production build (dist/); port 4319 only the drafts build (dist-review/). Lighthouse runs against 4318. Before reusing a running preview, check which port it is.
4. Protected gate, output must be empty:
   git diff main -- server cases rules src/engine/engine.ts src/engine/types.ts src/engine/codename.ts src/engine/week.ts
   and learning/approvals.json must be exactly {}.
5. Tick the task's boxes, append to LOG.md (what, tests, scores, not checked, needs you), commit with the session attribution lines. Screenshots are not committed.
6. A gate you cannot pass: revert your own change, log why, mark the task blocked, move on.
7. Never run learning:approve. Never push, merge or deploy. Do not spawn agents. Send Bash calls in their own response, not batched with web searches.

When Task 17 is done and nothing else can proceed, summarise "Needs you", then output <promise>LEARNING LOOP DONE</promise> only if true. Blocked tasks are listed, not hidden.
```
Start: `/ralph-loop "Follow docs/learning-loop/PROMPT.md exactly. One task per iteration." --max-iterations 20 --completion-promise "LEARNING LOOP DONE"`. Before iteration 1: create `docs/learning-loop/{PROMPT,LOG}.md`, ignore `docs/learning-loop/shots/`, commit.
