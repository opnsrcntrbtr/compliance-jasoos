# Learning loop log

## Before pass 1 (30 Nov 2026)
- Branch `feat/learning-gaps` from `main` at v0.10. Spec and plan approved by the owner.
- Baseline from the v0.10 release: 210 tests; home Lighthouse mobile 96 / a11y 100, LCP 2.73 s, CLS 0.000; desktop 100.

## Needs you
(Collected here and in each pass.)

## Pass 1: guide logic (Task 1)
- `src/learning/guide.ts`: lines, what-now order, when to speak, and a safety check on every line. Test first (module missing), then 29/29. Full suite 239/239; build passes.
- Safety check flags suspect, witness, evidence and rule names, regulator names, legal references, any number but the hint cost, and more than two sentences.
- Not run: screenshots and Lighthouse, because nothing imports the module yet and the built asset names are identical. Protected diff empty; `approvals.json` not created yet (Task 4).
- Limit: the safety check cannot tell whether a line hints at the answer in other words. The owner reads the lines in the review sheet.
