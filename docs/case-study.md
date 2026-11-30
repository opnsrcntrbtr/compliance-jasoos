# Case study: Compliance Jasoos

Last updated 30 Nov 2026. Full evidence and limits are in the [research report](../reports/Compliance%20Jasoos%20enhancement%20research.md). The [baseline audit](audit-baseline.md) records the starting point. For learning, not legal advice.

## The problem

AI product managers have to judge who is accountable when an AI feature breaks a rule, what proves it and what should have been built. Compliance Jasoos turns that judgement into an investigation. Each case is an AI feature at a fictional Indian financial firm.

## Learning goals

These are **skills practised**. No study has yet measured whether players learn them, and nothing here is a certification. Each is meant to be judged on the first attempt at an unseen case without paid hints. Any pass mark is a design choice. Bloom and SOLO levels are design labels, not proof that a score is valid. SOLO levels below are this project's own assignment.

| Objective | The player can | Revised Bloom | SOLO | Local evidence | In the game at baseline |
|---|---|---|---|---|---|
| LO1 Accountability | Name the accountable party, as distinct from builder, vendor or user | Analyse | Relational | First culprit choice | Accused, not recorded as first choice (recorded locally since pass 7) |
| LO2 Evidence | Pin enough key cards and no irrelevant ones | Analyse / Evaluate | Multistructural to relational | Precision and recall of pins | Partly (proof bonus). Since pass 6 the debrief compares pins with the proof; since pass 7 first-try pins are counted locally |
| LO3 Rule | Pick the main rule over plausible distractors | Apply / Analyse | Relational | First rule choice | Accused, not recorded as first choice (recorded locally since pass 7) |
| LO4 Linking | Match each card to the part of the rule it bears on | Analyse | Relational | Match to authored key | No |
| LO5 Remediation | Choose fixes that address the failure and reject non-fixes | Evaluate | Relational | Match to authored set | No (fixes are shown only). Since pass 6 the player may pick one change from three, unscored and not recorded; this is not yet the full objective |
| LO6 Transfer | Use an earlier principle on new facts | Apply | Extended abstract | Delayed new vignette | No |

## Design principles

1. **The model never decides.** Outcomes are fixed data and the model voices witnesses. The model does propose which facts a free-typed answer reveals, and the engine gates them.
2. **Law is fixed text with a source and a check date.** This controls what the game says. It does not prove the text is still current, so rules also need a check against the regulator's withdrawn or rescinded list.
3. **Every case is solvable without the model.** The build enforces it. Written answers are a first-class mode, because many devices cannot run the model (the share is unknown).
4. **Play stays on the device.** The exceptions: best scores post to the server by default (switchable in Settings), LinkedIn sign-in is optional, and optional Google online voices (off by default) send the game text being read to Google.
5. **Deterministic, ungraded-by-AI learning.** Feedback and any answer keys are authored in the case and rule files.
6. **Fictional firms and people** with coined names.

## Read aloud (v0.8)

An optional access feature, not a claim about learning: one meta-analysis found no reliable comprehension gain from listening while reading at one's own pace ([Clinton-Lisell 2023](https://files.eric.ed.gov/fulltext/EJ1403866.pdf)). Details and sources: [voices report](../reports/Chrome%20network%20voices%20for%20game%20narration.md).

| Decision | Why |
|---|---|
| The speech code takes content ids, not text | A network voice can then receive only text looked up from the case and rule files |
| Typed, AI-written and play-dependent text stays on-device or unspoken | It can reveal what the player wrote or did |
| Every utterance names its voice | The browser's default voice can be a network one |
| One voice for all witnesses, chosen from an allow-and-rank list | On a real Mac, rotating through voices gave two witnesses novelty voices. Fake test voices had missed this |
| Off on Android and Linux touch devices | The browser's "local" flag proves nothing there |

**Research attribute:** a privacy promise that depends on a browser method has to be enforced in the code that calls it, and tested against a real device's voice list as well as a fake one.

## What is distinctive

The claim, with its limits: *In a limited, English-only search on 29 November 2026, with no hands-on comparison, we did not find a product combining India-specific AI compliance cases, fixed sourced law, deterministic outcomes and optional on-device witness voices.* This is "not found", not "first".

Neighbours: [AI Under Review](https://aigovcoded.com/ai-under-review) has a similar investigation premise. Authored clue gating for LLM detective characters has [prior research](https://arxiv.org/html/2609.23043).

| Attribute | How to describe it | Evidence still to publish |
|---|---|---|
| Model never decides | Fixed outcomes; model voices only | State-gating and scoring tests |
| Solvable without the model | Build-enforced guarantee | A comparison of script and model play |
| Fixed, sourced, dated law | A maintained practice, not a guarantee | A rule-change log |
| Layered witness guardrails | State what each check catches and misses; claim no prevention | A human-labelled transcript audit with counts, versions and latency |
| On-device voice, limited data | State the exceptions beside the benefit | A data-flow account matching the privacy page |

**Research contribution being built:** treating *rule currency* and *spoken accuracy* as separate, repeatable audits. A structural check can pass while the substance goes untested: a live regulator page can carry withdrawn law, and a schema-valid reply can carry an invented fact.

## India focus, with outward comparison

India's rules are the subject. The foreign frameworks are "related idea" labels, in this document only (not in the game or `rules.json`). The ratings are research judgements. NIST AI RMF is voluntary and ISO/IEC 42001 is a management-system standard, so neither sets Indian duties. ISO is mapped at clause level from a free preview, with no Annex A controls. Nothing below means an Indian case also breaks the EU AI Act.

| Indian theme | NIST AI RMF 1.0 | ISO/IEC 42001 clauses | EU AI Act |
|---|---|---|---|
| Firm responsibility for AI | Strong: Govern 2 and 6.1, Manage 3 | Partial: 5.3 | Partial: Art 26, high-risk deployers only |
| Disclosing AI use in advice | Partial: Measure 2.8 | Partial: 7.4 | Partial: Art 50(1) is narrower |
| Consent and data minimisation | Partial: Measure 2.10 | Partial: 6.1.4 | Not an appropriate comparison |
| Credit limits and offer ranking | Partial: Map 3.5; Measure 2.8, 2.11 | Partial: 8.1 or 6.1.4 | Partial at most |
| Video-KYC staffing and liveness | Partial to strong: Map 3.5, Measure 2.7 | Partial: 7.2, 8.1 | Art 14 similar in idea; applicability unchecked |
| Synthetic-content labelling | Partial: Measure 2.8 | No specific clause seen | Strong: Art 50(2), 50(4) |

Sources: [NIST AI 100-1](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.100-1.pdf), [ISO/IEC 42001 preview](https://cdn.standards.iteh.ai/samples/81230/4c1911ebc9a641fcb6ee21aa09c28ad3/ISO-IEC-42001-2023.pdf), EU AI Act Service Desk [Art 50](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50), [Art 26](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-26), [Art 14](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-14), [Annex III](https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-3), and [Regulation (EU) 2026/1744](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202601744), which moves the relevant Annex III duties to 2 Dec 2027. A search summary says AI RMF 1.0 is under revision.

As of the research date, MeitY's AI Governance Guidelines, RBI's FREE-AI report, SEBI's AI/ML paper and RBI's draft model-risk guidance were advisory, consultation or draft material. They can inform readiness reviews and good-practice fixes, but not breach cases.

## Evidence behind the learning design

| Feature | Best reference | How far it carries |
|---|---|---|
| Choice-specific feedback | [Shute 2008](https://myweb.fsu.edu/vshute/pdf/shute%202008_b.pdf); [Wisniewski et al. 2020](https://www.frontiersin.org/articles/10.3389/fpsyg.2019.03087/full) | General feedback research, not this game |
| Staged debrief | [PEARLS](https://case.edu/nursing/sites/default/files/2018-05/Article-Eppich-PEARLS.pdf) | A facilitated healthcare framework, not a trial of solo games |
| Recall of earlier cases | [Rowland 2014](https://courseware.epfl.ch/assets/courseware/v1/fdde2f0aa590bf3b1324077a6bf1540c/asset-v1%3AEPFL%2BDEMO%2B2020%2Btype%40asset%2Bblock/Rowland2014-meta-analysis.pdf) (testing vs restudy g = 0.50; 0.73 with feedback) | Strong for retrieval in general |
| Local learning record | [Evidence-Centered Design](https://myweb.fsu.edu/vshute/pdf/saecdpreprint.pdf) | Seen in summary only |
| Context: games in general | [Wouters et al. 2013](https://research-portal.uu.nl/en/publications/a-meta-analysis-of-the-cognitive-and-motivational-effects-of-seri/) (learning d = 0.29) | Not this game's expected result |

## Evaluation plan (not yet run)

Three questions: do players improve on matched unseen scenarios; does any gain last one to two weeks; and does the on-device model change learning or experience compared with the script? Run a consented study outside normal play: counterbalanced pre- and post-test forms, a reading-only comparison group, files the participant exports themselves, a validated player-experience scale and a question about noticing invented statements. About 30 people would make it exploratory. Leaderboard logs must not be reused, and no analytics are added.

## Known limits

- The latest witness eval (84/86 turns) is not a hallucination or leakage rate, covers one high-end machine, and predates two cases and the renamed cast.
- No screen-reader pass has been done. Offline play was checked on the live site (it works from the second visit), not audited further.
- Read-aloud: tested mainly with a fake speech engine. One listener reported the unreal-voice fault; the fixed sound has not been confirmed in writing. The real Google request has not been captured, so what headers or cookies it carries is unknown. The Google notice has had no legal review. Not tested on Android, Windows, Linux or ChromeOS.
- Some research sources were seen only as search summaries (the report says which; the raw research notes are kept locally and are not in the repository).
- Accessibility target: WCAG 2.2 AA, chosen voluntarily. No legal compliance or exemption claim is made.

## Changelog

| Date | Pass | Change | Gate |
|---|---|---|---|
| 29 Nov 2026 | 0 | Research, baseline audit, case study and backlog | build and 57 tests pass |
| 29 Nov 2026 | 1 | Build now rejects a rule whose primary link is not on an official host. Three law-firm links replaced. **Content correction:** the game said no mutual fund may promise or assure returns. That wording was not found in the Fifth Schedule or in Chapter 14 of the 20 Mar 2026 mutual fund master circular, so the text now says what those do bar. An express ban in SEBI's common advertisement code starts on 8 Apr 2027. | build, validation and 67 tests pass; copy changes not replayed in a browser |
| 29 Nov 2026 | 2 | **Content correction:** case 03 cited the RBI Digital Lending Directions, 2025, which are on RBI's withdrawn list. It now cites the NBFC Credit Facilities Directions, which also bar lending apps from contact lists, files and media. The algo rule now cites the broker master circular that absorbed the 4 Feb 2025 circular. The video KYC rule is unchanged and unverified against the newer small finance bank Directions. | build, validation and 67 tests pass; copy changes not replayed in a browser |
| 29 Nov 2026 | 3 | Case screen no longer scrolls sideways at 320 px; featured-case tag contrast fixed; `robots.txt` added. Lighthouse home page: accessibility 96 to 100 and SEO 92 to 100. The best-practices rise seen then came from blocking the production API in the test, not from the change. For like-for-like speed numbers see "After the loop" in the [audit](audit-baseline.md); the 99 and 2.1 s first baseline used different settings. Case 01 played to debrief at 320 px, which also showed the pass 1 and 2 copy; case 03 rule book checked on desktop. | build, validation and 67 tests pass |
| 29 Nov 2026 | 4 | Focus is kept after closing the tour, pinning, switching witnesses or phone panes, using the last hint, and changing screens. Witness tabs follow the tabs pattern with arrow keys; skip links added; rule source links are 24 px tall. Case 01 solved by keyboard only in headless Chromium, with focus never on the page body at the recorded steps. No screen-reader pass. | build, validation and 70 tests pass |
| 29 Nov 2026 | 5 | A wrong accusation now explains why the chosen suspect or rule does not fit. The text is authored in the case files; the build requires it for every wrong option, and a test checks it does not name the answer (a word check, so a hint by paraphrase would still pass). Scoring unchanged. Not yet tested with learners. | build, validation and 85 tests pass |
| 29 Nov 2026 | 6 | Staged debrief: the player may pick one change from three authored options (unscored, not saved or sent), or skip; then sees pinned cards beside the proof, one take-away, the explanation, and only then score, rank and badges. Both paths played by keyboard in headless Chromium with no network request after the verdict (production API blocked, auto-post off). Not yet tested with learners. | build, validation and 95 tests pass |
| 29 Nov 2026 | 7 | Local learning record: the first accusation on each case (party, rule, pins, hints, time) is frozen in the browser; replays are practice. Profile shows "skills practised" counts, with export and delete. The record itself is not sent; a posted score still sends its case log, which lists that play's accusations. No request was seen during verdicts, export or delete in a headless run. Privacy page updated. | build, validation and 101 tests pass |
| 29 Nov 2026 | 8 | The game now also replaces a witness reply that uses a legal term not on the witness card. The eval gained probes for early disclosure, other witnesses' knowledge, false premises and multi-turn pressure, flagged by word overlap for hand review. **The eval was not run** (no Gemini Nano here), so how often the new guard triggers is unknown. Platform requirements and the "no servers" wording corrected. | build, validation and 117 tests pass; evals page loads |
| 29 Nov 2026 | 9 | **No new case.** "The Limit That Raised Itself" is blocked: the current NBFC Directions text does not confirm that such a lender may run a revolving limit, and a search summary reports a draft that would bar most NBFC revolving credit (not read). Para 8(2) was verified as quoted. | no code change |
| 29 Nov 2026 | final | All 7 cases solved end to end with written answers. Fixed a 320 px overflow on the case 07 debrief. Accessibility 96 to 100 on the home page. **Mobile LCP regressed from 2.4 s to 2.6 s** (see [audit](audit-baseline.md)). | build, validation and 117 tests pass |
| 29 Nov 2026 | release | The home header is now in `index.html`, so it paints before the script runs. With throttling applied in the browser, mobile LCP is 1.5 s (original and pre-fix builds: 1.9 s); the simulated score still reads 2.6 s, and the earlier "regression" did not appear under applied throttling. Case 06 now shows players that its citation is being re-checked. | build, validation and 121 tests pass |
| 29 Nov 2026 | voices 1 | Speech module (`src/audio/speech.ts`) with a privacy guard: callers pass content ids, not text; a Google voice can receive only text resolved from the case and rule files or a fixed sentence; typed, AI-written and play-dependent text is on-device or silent; every utterance sets its voice explicitly; read-aloud is off on Android. Not yet connected to the interface. Tested with a fake speech engine only. | build, validation and tests pass |
| 29 Nov 2026 | voices 2 | Read-aloud settings (all off by default), the Google notice shown above its switch (the switch appears only where a listed Google voice exists), and updated privacy page, README and project rule. **Security fix:** an automated review found that Android in desktop-site mode would pass the Android block; a Linux browser string on a touch device is now blocked too, checked for every spoken chunk. Not tested on a real Android device. | build, validation and 162 tests pass |
| 29 Nov 2026 | voices 3 | Witness replies can be read aloud from one control under the chat (a menu picks the reply), so nothing is added to the announced chat log. Optional auto-read of new replies, only after the player asks. With a fake speech engine: Google off used an on-device voice; Google on used a Google voice in a written-answer interview and an on-device voice for every line in a simulated AI interview; typed text was not spoken. Fixed a pitch mismatch between a witness's written and AI lines. No real audio tested. | build, validation and 168 tests pass |
| 29 Nov 2026 | voices 4 | Listen buttons for the case file, each rule card (including the re-check notice) and the fixed parts of the debrief; sections built from the player's play have none. Cases 01 and 06 played to the debrief with a fake speech engine, every button pressed: Google off used only an on-device voice; Google on sent only text found word for word in the case and rule files. 320 px had no sideways scroll. | build, validation and 175 tests pass |
| 29 Nov 2026 | voices 5 | Voice test page (`#/voices`): lists the browser's voices and which the game would use; Test buttons read one fixed sentence with a chosen voice, under the same rules (no network voice with the switch off; a failed test reports failure rather than switching voice). Checked with a fake speech engine, including a browser with no voices. | build, validation and 180 tests pass |
| 29 Nov 2026 | voices final | End-of-loop checks with a fake speech engine and a fake on-device model: no AI-written or typed text reached a network voice. Simulated mobile LCP 2.6 s to 2.7 s; unchanged at 1.5 s with applied throttling (see [audit](audit-baseline.md)). Not heard on any real voice. | build, validation and 180 tests pass |
| 29 Nov 2026 | voices fix | **Found on a real device:** the second and third witnesses sounded unreal. Cause: witnesses took successive on-device voices, and on the tester's Mac the second and third were Apple's novelty voices "Albert" and "Bad News"; the fake test voices had no such entries. Now every witness uses one best voice at normal pitch, novelty and old synthetic voices are left out, and the player can choose the voice in Settings. Tests use the Mac's real voice order. The new voice list was confirmed on that Mac; the sound itself has not been re-judged by a listener. | build, validation and 187 tests pass |
| 29 Nov 2026 | v0.8 release | Read-aloud published. | build, validation and tests pass |
| 29 Nov 2026 | v0.9 | The game is now called Compliance Jasoos (*jasoos*: detective). The web address, saved progress, case ids and scoring are unchanged. Earlier entries use the new name. | build, validation and tests pass |
| 30 Nov 2026 | v0.10 release | Interface polish: lamp-lit evidence board and paper case files; phone case header 341 px to 167 px at 320 wide; case list higher on the home page; the proof tray stays in view with its strings attached; screens no longer wait for the on-device AI check (it stayed pending over 15 s in headless Chrome). Evidence found so far is now shown out of the total. Found after the automated audits scored 100: orange text on textured paper at 4.41:1, which Lighthouse does not judge over background images; fixed. Home page Lighthouse unchanged (performance 96 mobile, 100 desktop; accessibility 100; simulated mobile LCP 2.73 s). Not tested on a real phone, with a screen reader, with a real on-device model or with players. Details: [loop log](ui-loop/LOG.md). | build, validation and 210 tests pass |

### Rule-change log

| Rule | Change on 29 Nov 2026 | Text opened |
|---|---|---|
| `sebi-mf-no-assured-returns` | Narrowed to misleading and projection-based statements and indicative yields; official link | Mutual Funds Regulations (consolidated), Fifth Schedule; master circular paras 14.4–14.5; Intermediaries Regulations reg 16O |
| `sebi-unregistered-association` | Official link; added the specified-digital-platform exception; in force 29 Aug 2024 | Intermediaries Regulations reg 16A |
| `sebi-ai-responsibility` | Added reg 16C pinpoint | reg 16C |
| `dpdp-breach-72h` | Official link; added the Board's power to extend the 72 hours | DPDP Rules, 2025, rule 7 and commencement clause |
| `rbi-dl-consent` | Recited from withdrawn Directions to NBFC Directions para 13, adding the ban on access to contacts, files, call logs and telephony | RBI withdrawn list; NBFC Credit Facilities Directions (updated 15 Jul 2026), paras 6–14 |
| `rbi-dl-grievance` | Recited to para 12; limited to NBFC digital lending | Same |
| `sebi-retail-algo` | Recited to master circular paras 59.15–59.17 (rescission of the 4 Feb 2025 circular is at Appendix Sr. 119–130); summary now says empanelled providers and per-algo exchange permission | Stock Brokers master circular, 17 Jun 2025; circular .../2025/132 of 30 Sep 2025 |
| `rbi-vcip` | **Wording unchanged, still dated 28 Nov 2026**; now carries a visible "under re-check" notice | RBI withdrawn list (includes the 14 Aug 2025 KYC 2nd Amendment Directions); title page of the Small Finance Banks KYC Directions. The Directions' text (PDF behind a CAPTCHA) not opened |
