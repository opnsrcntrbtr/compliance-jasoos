# Compliance Detective

**A noir investigation game for aspiring AI product managers.** AI features at fictional Indian financial firms have broken real rules. Question the witnesses, pin the evidence, and name who is accountable, which rule they broke, and the proof.

Witnesses are voiced by **Gemini Nano running on your own computer** through Chrome's built-in [Prompt API](https://developer.chrome.com/docs/ai/prompt-api). No servers, no API keys, nothing you type leaves the device. Without Gemini Nano, every case still plays with written answers.

Play: https://play.ainpm.in (installable as a desktop app from Chrome on Mac and Windows)

## Cases

| # | Case | Real rule |
| --- | --- | --- |
| 1 | The Guaranteed-Return Bot | SEBI (Intermediaries) (Amendment) Regulations, 2025: the regulated firm is solely responsible for its AI tools' output; mutual funds may not assure returns |
| 2 | The Avatar Guru | SEBI amendments of 26 Aug 2024: no association with unregistered advisers or unpermitted return claims |
| 3 | The Consent Shortcut | RBI (Digital Lending) Directions, 2025: need-based data, explicit consent, grievance officer |
| 4 | The Silent Leak | CERT-In Directions of 28 Apr 2022: report data leaks within 6 hours |
| 5 | The Readiness Review | DPDP Act, 2023 and DPDP Rules, 2025: purpose-limited consent, from 13 May 2027 |
| 6 | The Borrowed Face | RBI KYC Direction, 2016 (updated 14 Aug 2025), para 18: video KYC run by the lender's own trained officials, with liveness checks and concurrent audit |
| 7 | The Autopilot Strategy | SEBI retail algo framework (circular of 4 Feb 2025), for all brokers from 1 Apr 2026: retail algo strategies registered with the exchange |

An insurance case is planned once the IRDAI text can be checked against the official source.

Rules were checked against their sources on 28 Nov 2026. **For learning, not legal advice.**

## How the AI is used

- Each witness is a Gemini Nano session whose system prompt is a hand-written witness card.
- Replies are constrained to JSON (`responseConstraint`): a line of dialogue and the ids of facts it states.
- The engine accepts a fact only if the witness knows it and the question is about it; replies that are too long or contain numbers not in the card fall back to the written answer.
- Guilt, evidence and rules are never decided by the model.

## Requirements for live witnesses

Desktop Chrome 148 or later on Windows, macOS, Linux or Chromebook Plus, 16 GB RAM, 4+ CPU cores and 22 GB free disk for the one-time model download.

## Scores and the leaderboard

- **Score per case:** 100, minus 25 per wrong accusation, minus 10 per hint (max 2), minus 10 for a partial-credit rule, plus 5 if every pinned card is relevant and 5 if you pinned every key card (max 110). A live meter on the case screen shows what the next correct accusation is worth; the debrief shows the tally.
- **Clean solve:** no wrong accusations and no hints. Clean solves drive streaks and badges.
- **Codenames:** Hinglish, from word lists: an Indian word from the monsoon, the street or detective slang plus an Indian bird or animal (for example *Khufiya Falcon 58*, khufiya: undercover); reroll until your first score posts. Ranks: Khabri (Informant), Hawaldar (Constable), Jasoos (Detective), Daroga (Inspector), Bada Jasoos (Chief Detective).
- **Leaderboard:** best scores post automatically (switch off in Settings). The API in `server/` (Vercel Functions plus Upstash Redis free tier) replays each case log with the game's engine and refuses scores the log does not produce. Boards: all-time, this week (resets Monday 00:00 IST), and a podium per case. That proves a score is possible, not that nobody looked up an answer; hints are self-reported.
- **Profile and badges:** a profile page with stats and rank history; six badges.
- **Case of the week:** one featured case each week (rotates Monday, IST) with its own weekly mini-board.
- **Sign in with LinkedIn (optional):** show your name and photo on boards (opt-in), private leagues by invite link, and one-click posting of the case-file carousel as a LinkedIn document post (asked only when you post). See `public/privacy.html`.
- **LinkedIn share kit (spoiler-free):** a 6-slide case-file PDF carousel and a portrait image (1080 × 1350), drawn on the device; a Wordle-style result line (🟥 wrong, 🟩 solved, 📌 key cards, 💡 hints); post text with the hook first and no links; and a ready first comment with links to the game, the case study and ainpm.in.

## Develop

```bash
npm install
npm run dev            # http://localhost:5173
npm test               # engine tests
npm run validate:cases # every case solvable without the model
npm run build
```

Witness eval: run `npm run dev`, open `/evals/` in Chrome with Gemini Nano and press Run.

## Licence

MIT for code. Fonts (Source Serif 4, Inter, JetBrains Mono) under the SIL Open Font License 1.1. Made by [Ian Pinto](https://ainpm.in).
