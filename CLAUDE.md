# Compliance Detective

A noir investigation game for aspiring AI product managers. Each case is an AI feature at a fictional Indian financial firm that broke a real Indian rule. Witnesses are voiced by Chrome's on-device Gemini Nano (Prompt API, `LanguageModel`); everything else is deterministic.

## Golden rules

1. **The model never decides.** Guilt, evidence and the rule live in `cases/*.json`. Nano only turns a witness card into dialogue. Any change that lets model output decide an outcome is a bug.
2. **Law is fixed text with a source.** Rules live in `rules/rules.json`, each with an official `url`, `inForce` and `checkedOn`. Never let a prompt, a witness line or UI copy state law that is not in that file. Do not quote regulation numbers that were not confirmed in an official text.
3. **Every case must be solvable without the model.** `npm run validate:cases` enforces it; the build fails otherwise.
4. **Nothing leaves the device during play.** No analytics, no remote fonts, no API keys in the client. Progress is in `localStorage`. The one exception is posting best scores to `server/` (codename, case id, case log, hint count): automatic by default, switchable in Settings, never personal data or free text. The other exception is optional Google online voices for read-aloud: a separate switch, off by default, shown under a notice; Chrome then sends the text being read to Google. Only text written into the game may reach them (`src/audio/speech.ts` enforces this): never typed or AI-written text, never anything built from how the player played.
5. **Fictional firms and people, with coined Indian-inspired names.** Every person's first and last name and every firm name is coined from monsoon, landscape, street and nature words (megh, kinara, jheel, neem…): not a common real name, not religious, not a famous person, and not a real entity. Check firm names against SEBI and RBI registers and a web search before publishing a new case.

6. **One scoring engine.** `src/engine/engine.ts` scores the game; `server/lib/shared/` is a generated copy (`npm run sync:server`, run by `build`). Never edit the copy; a test fails if it drifts.
8. **LinkedIn is optional and minimal.** Sign-in asks only for `openid profile`; posting (`w_member_social`) is asked at the moment of posting, and nothing posts without the player pressing Publish. Names show only after opt-in. Tokens are encrypted; sessions are stored hashed; Delete my account erases name, photo, tokens and league memberships. The Connections API is partner-only, so leagues use invite links. Keep `public/privacy.html` true.
7. **Codenames only from word lists.** `src/engine/codename.ts`; the server rejects anything else.

## Layout

- `cases/` case files (content). `rules/` rule book (content).
- `src/engine/` types, state, fact gating, scoring, number guard. Pure functions; unit-tested.
- `src/ai/nano.ts` Prompt API adapter (availability, download, system prompt, JSON schema). `src/ai/voice.ts` applies the guards and falls back to the written script.
- `src/ui/` plain DOM screens: home, case, debrief. `src/ui/dom.ts` sets text only, never HTML.
- `evals/` in-Chrome witness eval (target: 90% of turns pass every check).
- `scripts/validate-cases.ts` content checks. `tests/` Vitest.

## Commands

- `npm run dev` · `npm test` · `npm run validate:cases` · `npm run build` (validate, typecheck, build)

## Adding a case

Use the `write-case` skill in `.claude/skills/write-case/`. Then run `npm run validate:cases`, `npm test`, and the witness eval in Chrome.

## Platform facts (checked 28 Nov 2026)

Prompt API on the web: desktop Chrome 148+, Windows, macOS, Linux, Chromebook Plus; 22 GB free disk, 16 GB RAM, 4+ cores; model download needs a user gesture; English, plus Spanish and Japanese since Chrome 140; no temperature or top-K in this launch; `responseConstraint` takes a JSON Schema object.
