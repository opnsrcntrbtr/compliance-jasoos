# Learning loop log

## Before pass 1 (30 Nov 2026)
- Branch `feat/learning-gaps` from `main` at v0.10. Spec and plan approved by the owner.
- Baseline from the v0.10 release: 210 tests; home Lighthouse mobile 96 / a11y 100, LCP 2.73 s, CLS 0.000; desktop 100.

## Needs you
(Collected here and in each pass.)
- Pass 2, mascot name: keep "Rimjha"? Web searches found no person or business with that spelling. Its root, Rimjhim, is a given name in real use (public figures came up). If that is too close for CLAUDE.md rule 5, rename `GUIDE_NAME` (one line). The SEBI and RBI registers were not queried directly.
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
