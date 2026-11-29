# Baseline audit (29 Nov 2026, before any changes)

Build of commit `0aeefbf`, served with `vite preview` on localhost. Use the same setup for later comparisons. Gate: `npm run build` passes; `npm test` 57/57.

## Lighthouse 12

| Preset | Performance | Accessibility | Best practices | SEO | FCP | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| Desktop | 100 | 96 | 96 | 92 | 0.3 s | 0.8 s | 0 | 0 ms |
| Mobile (simulated) | 99 | 96 | 96 | 92 | 1.4 s | 2.1 s | 0 | 0 ms |

Failing audits:
- `color-contrast`: `.cow-tag` on the featured case card is 1.69:1 (needs 4.5:1).
- `robots-txt`: no robots.txt, so the HTML shell is returned.
- `errors-in-console`: CORS errors from `api.play.ainpm.in`. This is caused by the localhost origin, not by the app.

## Manual checks (Playwright, Case 01, Nano unavailable)

| # | Finding | Where |
|---|---|---|
| A1 | At 320 px wide the case screen scrolls sideways (scrollWidth 379): the chat pane and witness tabs overflow and bubble text is cut off (WCAG 1.4.10 Reflow) | `.chat`, `.tabs` |
| A2 | After the tour is closed, focus drops to `body` | `src/ui/tutorial.ts` |
| A3 | The witness tabs have no `tabpanel`, and all three have `tabIndex=0` (the APG tabs pattern uses one tab stop plus arrow keys) | `src/ui/case.ts` |
| A4 | No skip link | case screen |
| A5 | Rule source links are under 24 px high or wide (check the 2.5.8 spacing and inline exceptions before changing) | rule book |
| A6 | The tour has `role=dialog`, `aria-modal=false`; Escape closes it | `src/ui/tutorial.ts` |

Working: the chat is a `role=log` with polite announcements; form fields are labelled; after asking a chip question, focus moves to the question input; the debrief moves focus to its `h1` (code reading); reduced-motion rules exist.

Not checked: screen reader output, the live site's service worker and offline use, and Gemini Nano turns (Nano is unavailable in this browser).

## Content integrity (golden rule 2: official `url` for every rule)

| Rule id | `url` host | Issue |
|---|---|---|
| `sebi-mf-no-assured-returns` | lkslaw.com | Law-firm article used as the official URL |
| `sebi-unregistered-association` | azbpartners.com | Law-firm article used as the official URL |
| `dpdp-breach-72h` | khaitanco.com | Law-firm PDF used as the official URL |

`npm run validate:cases` does not catch this.

## After the loop (29 Nov 2026, same machine)

### Lighthouse 12, home page, local build

The first baseline above did not block the production API; the runs below do, for both builds, so they are like for like. Original build = commit `0aeefbf`. Three runs each for mobile; desktop was run three times on the new build only.

| Build | Preset | Performance | Accessibility | Best practices | SEO | FCP | LCP | CLS |
|---|---|---|---|---|---|---|---|---|
| Original | Mobile | 98 | 96 | 100 | 92 | 1.2 s | 2.4 s | 0.019 |
| New | Mobile | 97 | 100 | 100 | 100 | 1.2–1.4 s | **2.6 s** | 0–0.019 |
| New | Desktop | 100 | 100 | 100 | 100 | 0.3 s | 0.6 s | 0–0.012 |

- **Regression:** simulated mobile LCP rose by about 0.2 s, past the 2.5 s "good" line. The LCP element is the home page intro paragraph, which is drawn by JavaScript. The bundle grew (new feedback and debrief text, new code); the cause is not proven. Likely: `dist/index.html` preloads the shared chunk with the case text (`guards-*.js`, 55 to 67 KB), and the main script grew from 78 to 84 KB. These Lighthouse runs were made before a last two-line CSS fix.
- The small layout shift is also in the original build, so the changes did not introduce it. The baseline's CLS of 0 came from different test settings.

### Manual checks (headless Chromium; written answers only)

| Finding | Result |
|---|---|
| A1 reflow at 320 px | All 7 cases solved. Three case panes and both debrief stages measured; home, profile, settings, leaderboard 320 px. One overflow (case 07 debrief, 335 px) was found, fixed and re-measured at 320 px |
| A2 focus after tour | Fixed |
| A3 witness tabs | Tab panel, one tab stop, arrow, Home and End keys |
| A4 skip links | Added |
| A5 rule source links | 24 px tall |
| A6 non-modal tour | Left non-modal on purpose; Escape closes and focus returns |
| Keyboard only | Case 01 solved from the home screen, including the staged debrief; focus not on `body` at the recorded steps |
| Contrast, robots.txt | Lighthouse audits pass on the home page (other screens not audited) |
| Page errors | None thrown while solving all 7 cases |

Not checked: screen reader output, the live site and its service worker, offline use, any Gemini Nano turn, and a real phone.

## Release check (29 Nov 2026): home header moved into index.html

Lighthouse 12, mobile, production API blocked, three runs per build, all builds served the same way.

| Build | Simulated throttling (default): LCP | Applied throttling (`--throttling-method=devtools`): FCP / LCP / score |
|---|---|---|
| Original (`0aeefbf`) | 2.4 s | 1.5 s / 1.9 s / 99 |
| Before this fix | 2.6 s | 1.5 s / 1.9 s / 99 |
| Release | 2.6 s | 1.5 s / **1.5 s** / 100 |

The default score estimates timing from a fast local load; because the scripts finish before the first paint there, the estimate still makes the text wait for them. With the slowdown actually applied, the "regression" reported above did not appear, and the release paints its main text 0.4 s sooner than the original. Both are lab numbers; neither says what real players see.

Also checked: 320 px home, case 06 rule book and debrief; the static header stays hidden on a deep link while the script is blocked; no page errors.

## Read-aloud checks (29 Nov 2026, branch `feat/read-aloud`)

All speech checks use a **fake speech engine** in headless Chromium and, for AI interviews, a fake on-device model. No real voice was played and no network traffic from a real voice was captured.

| Check | Result |
|---|---|
| Cases 03 and 07 to the debrief, every Listen control used; Google off | 133 pieces spoken, none by a network voice |
| Same, Google on, written answers | 133 of 133 by a Google voice; every one found word for word in the case or rule files |
| Same, Google on, simulated AI interview | 12 AI-written pieces, none by a network voice; 93 other pieces online, all authored and by a listed Google voice |
| Typed question | Never spoken |
| 320 px | Case, debrief, settings and voice test screens: no sideways scroll |
| Keyboard | Case-file, rule, first reply and debrief controls pressed with Enter; settings and voice test pages tabbed through. Other reply presses used clicks |
| Page errors | None |

Lighthouse 12, mobile, production API blocked, three runs each (compare "Release check" above):

| | Simulated: LCP / score | Applied throttling: FCP / LCP / score |
|---|---|---|
| v0.7 release | 2.6 s / 97 | 1.5 s / 1.5 s / 100 |
| With read-aloud | **2.7 s** / 96 | 1.5 s / 1.5 s / 100 |

The main script grew from 84 to 99 KB. Accessibility, best practices and SEO stay at 100 on the home page.

Not checked: any real voice, the real Google request, offline or a network drop during speech, lines over 15 seconds on a real voice, a screen reader, a real Android device, Windows, Linux, ChromeOS, Safari or Firefox.
