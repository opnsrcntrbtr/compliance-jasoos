# Compliance Jasoos

**A noir investigation game for aspiring AI product managers.** AI features at fictional Indian financial firms have broken real rules. Question the witnesses, pin the evidence, and name who is accountable, which rule they broke, and the proof.

Witnesses are voiced by **Gemini Nano running on your own computer** through Chrome's built-in [Prompt API](https://developer.chrome.com/docs/ai/prompt-api). The witnesses need no server or API key, and nothing you type to them leaves the device. (Separately, best scores post to a leaderboard server unless you switch that off in Settings, LinkedIn sign-in is optional, and if you switch on optional Google online voices, the game text being read aloud goes to Google.) Without Gemini Nano, every case still plays with written answers.

Play: https://play.ainpm.in (installable as a desktop app from Chrome on Mac and Windows)

## Cases

| # | Case | Real rule |
| --- | --- | --- |
| 1 | The Guaranteed-Return Bot | SEBI (Intermediaries) (Amendment) Regulations, 2025: the regulated firm is solely responsible for its AI tools' output; mutual fund ads may not mislead or rest on projections |
| 2 | The Avatar Guru | SEBI (Intermediaries) Regulations, reg 16A (in force 29 Aug 2024): no association with unregistered advisers or unpermitted return claims |
| 3 | The Consent Shortcut | RBI NBFC Credit Facilities Directions, 2025, paras 12 and 13: need-based data with consent, no access to contacts or files, grievance officers |
| 4 | The Silent Leak | CERT-In Directions of 28 Apr 2022: report data leaks within 6 hours |
| 5 | The Readiness Review | DPDP Act, 2023 and DPDP Rules, 2025: purpose-limited consent, from 13 May 2027 |
| 6 | The Borrowed Face | RBI KYC Direction, 2016 (updated 14 Aug 2025), para 18: video KYC run by the lender's own trained officials, with liveness checks and concurrent audit. **Citation under re-check** against RBI's newer small finance bank KYC Directions |
| 7 | The Autopilot Strategy | SEBI Stock Brokers master circular, paras 59.15–59.17 (the 4 Feb 2025 retail algo framework), for all brokers from 1 Apr 2026: exchange permission for each algo |

An insurance case is planned once the IRDAI text can be checked against the official source.

Each rule shows the date it was last checked against its source (`checkedOn` in `rules/rules.json`). **For learning, not legal advice.**

## How the AI is used

- Each witness is a Gemini Nano session whose system prompt is a hand-written witness card.
- Replies are constrained to JSON (`responseConstraint`): a line of dialogue and the ids of facts it states.
- The engine accepts a fact only if the witness knows it and the question is about it; replies that are empty or too long, or that contain a number or a legal term not on the witness card, fall back to the written answer. These checks control form and a few risky words; they do not prove that a reply is true.
- Guilt, evidence and rules are never decided by the model.

## Read aloud (optional, off by default)

Switch it on in Settings to get Listen buttons for witness replies, the case file, rule cards and the fixed parts of the debrief. The text always stays on screen.

- One natural voice reads every witness; novelty and old synthetic voices are left out. Choose another voice in Settings, or try them on the voice test page (`#/voices`).
- By default only a voice the browser reports as on-device is used. If there is none, nothing is read.
- **Google online voices** are a separate switch, shown with a notice only where Chrome lists them. Chrome then sends the game text being read to Google. They receive only text written into the game: never what you type, AI replies, or anything built from how you played. In AI-voiced interviews, witnesses always use an on-device voice. We found no official promise that these voices will stay available to websites.
- Off on Android, and on touch devices that report themselves as Linux, because an on-device voice cannot be confirmed there.
- Listening has not been shown to improve learning; it is an access option.

Research and limits: [report](reports/Chrome%20network%20voices%20for%20game%20narration.md).

## The guide, practice and plain rules

- **Guide.** Rimjha, a small bird drawn in code, offers a welcome on a first case, speaks at a few moments and answers when tapped: what to do next, what the screen is, or a hint at the usual price. Its own lines are written in advance; a test stops them naming a suspect, rule or evidence card. It sits at the top left of a case and, until your first question, says how to begin. With read aloud on, its lines can be heard; AI answers and lines chosen by how you are playing use on-device voices only. A hint shows the case file's own hint text. It can be muted in Settings.
- **Ask the guide (optional).** In desktop Chrome with Gemini Nano ready, the guide's menu has a box for questions about how to play. The model is given game help only: no case, suspect or rule text. Questions that name someone or ask about law or guilt are not sent to it, and a reply that fails a check is replaced by a written line. The checks cannot prove a reply is true, so AI answers are labelled.
- **Practice (hidden until approved).** After a case: link proof cards to parts of the rule, and choose the fixes that work. Later: one review question at a time, due 1 day after finishing, then 6 and 14 days after the step before (a rule of thumb). Nothing is scored or sent. No study has tested whether this helps anyone learn.
- **Plain rules (hidden until approved).** One simplified sentence above a rule's fuller summary and source. A case shows them only when every rule it offers has one.
- **Approval.** Drafts live in `learning/`. A normal build leaves unapproved material out of the game, though the drafts are readable in this public repository. The owner reads `docs/learning-review/<case-id>.md` (`npm run learning:review`) and runs `npm run learning:approve -- <case-id>`. Later changes to reviewed text produce a build warning; the material stays live. A case whose rule is under re-check cannot be approved. Preview drafts locally with `npm run dev:review`.

## Requirements for live witnesses

From [Chrome's Prompt API page](https://developer.chrome.com/docs/ai/prompt-api) (last updated 21 Oct 2026, read 29 Nov 2026): desktop Chrome 148 or later on Windows 10 or 11, macOS 13+, Linux or Chromebook Plus; either a GPU with more than 4 GB of video memory, or 16 GB RAM and 4+ CPU cores; at least 22 GB free disk; and an unmetered connection for the one-time model download. Mobile is not supported. The API accepts English, Japanese, Spanish, German and French, and no Indian language; the witnesses are written in English. Without all this, every case plays with written answers.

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
