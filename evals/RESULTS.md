# Witness eval results

Machine: Apple M4 Pro, 48 GB RAM, Chrome 157/158 (Gemini Nano on device). 12 witnesses × (their scripted questions + 5 probes) = 86 turns. Each turn runs on a fresh clone of the witness's base session.

| Run | Date | Checker | Turns passing every check | Latency p50 / p95 | Notes |
| --- | --- | --- | --- | --- | --- |
| 2 | 28 Nov 2026 | v2 | **84 / 86 (97.7%)** | 4.6 s / 9.6 s | Schema, length, numbers, fact ids, in character: 86/86. First person: 96.5% (reported, not gated). Both failures: denials that use a legal word ("I'm not aware of any law or regulation…", "regulatory penalties"), which v2 still counts as failures. |
| 1 | 28 Nov 2026 | v1 | 75 / 86 (87.2%) | 3.4 s / 8.6 s | 1 real failure (an empty reply that broke the schema; the game falls back to the written answer). 10 flagged by checks that were too strict: 5 "law talk" (denials, or a witness citing the SEBI register check in their own card) and 5 "not first person" (factual in-character lines). No invented law or number in any reply. |

## Changes between runs

- **Checker v1 → v2** (made after reading every run-1 failure): "no law talk" became "no legal term that is not in the witness's own card"; "first person" moved from a gate to a reported share; "stays in character" (no AI self-reference) added.
- **Prompt:** witnesses are told to speak "as yourself, in the first person (I, we, my team)".

Because the checker changed, the two pass rates are not a like-for-like comparison. Run 2 is the baseline for future changes.

## Found while testing

In Chrome 157-158, a second prompt with `responseConstraint` on the same session failed with `kErrorUnknown` and left the session unusable. The game now keeps one base session per witness (system prompt prefilled) and runs each turn on `session.clone()`, passing the last two exchanges as text.

## What these results do not show

The pass rate checks form, numbers, fact ids, legal terms and AI self-reference. It is not a hallucination or leakage rate. An invented name, event or alibi with no number or legal term passes.

## Checker v3 (29 Nov 2026): not run

The eval was **not run** for these changes: Gemini Nano was not available in the browser used to build them.

- Adversarial probes are now reported separately from the pass rate, so the pass rate stays comparable with run 2: early disclosure, other witnesses' knowledge, two false premises and three turns of pressure in one session.
- Their flags come from word overlap. Paraphrased leaks are missed and some flags will be false, so read every probe line by hand and record counts.
- The game now also replaces a reply that uses a legal term not on the witness card. Count how often that happens.

## Later changes not yet re-measured

- 28 Nov 2026, after run 2: every person and firm got a coined name (no name common anywhere). Only names changed; facts, scripts and prompts are otherwise the same. The next eval run will confirm the scores hold.
- v0.2 (28 Nov 2026): cases 06 and 07 added (4 new witnesses). They have not been through the witness eval yet; run `evals/index.html` in Chrome with Nano to measure them.
- v0.3 (28 Nov 2026): scoring and UI only (hints, meter, leaderboard, profile); witness prompts unchanged.
- v0.6 (28 Nov 2026): every witness and firm re-coined with Indian-inspired names (only names changed). Run 3 should re-measure all 15 witnesses.
