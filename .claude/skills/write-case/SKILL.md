---
name: write-case
description: Author a new Compliance Detective case grounded in a real Indian rule, with witness cards Gemini Nano can voice and a solution the engine can check.
---

# Write a case

## 1. Pick the rule first
- One primary rule per case, plus 2 or 3 believable distractors from `rules/rules.json`.
- If the rule is new, add it to `rules/rules.json` with: `short` (one line), `title` (instrument name), `summary` (plain-English paraphrase, no quotes over 25 words), `inForce` (exact commencement), `url` (official source: sebi.gov.in, rbi.org.in, meity.gov.in, cert-in.org.in, indiacode.nic.in; a law-firm page only as `secondary`), `checkedOn` (today).
- Open the official text. Do not cite a regulation or paragraph number you have not seen there.
- Check whether the rule is in force on the in-game date. If not, make that the lesson (see case 5).

## 2. Design the failure
- An AI feature that a product team could plausibly ship, failing in a way the rule catches.
- Fictional firm and people with coined Indian-inspired names built from monsoon, landscape, street and nature words (e.g. Meghant Kinarwal, Kinaraghat Mutual Fund). Never a common real name, a religious word or deity name, or a famous person. Search SEBI and RBI registers and the web to make sure no name is a real entity.

## 3. Write the facts
- 4 to 6 facts. 2 are exhibits visible from the start. Each fact: `id`, `title`, `text` (concrete, with the numbers the debrief relies on), `triggers` (lower-case words a player would type).
- `solution.proof` lists the facts that prove the breach; `minProof` is usually 2.

## 4. Write 2 or 3 witnesses
- `knows` restates their facts in prose: the only things Nano may say.
- `hides` names what they withhold until asked directly.
- 2 to 4 `script` lines, each with an answer and the facts it reveals. Every fact must be revealed by some script line.
- `persona` in one sentence; `opener` and `deflect` in character.

## 5. Suspects, debrief
- 3 or 4 suspects including the right accountable party and tempting wrong ones (the vendor, the model, an individual, the customer).
- Debrief: `summary` (who, which rule, why, with the date it applies), `wrong`, 4 `fixes` a PM would ship, one-line `lesson`.

## 6. Check
- `npm run validate:cases` and `npm test` must pass.
- Run `/evals/` in Chrome with Gemini Nano; fix witness cards whose replies fail checks.
- Add the case import to `src/content.ts`.
