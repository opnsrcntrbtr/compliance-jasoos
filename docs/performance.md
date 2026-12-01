# Load speed

Measured 30 Nov 2026 on a local production preview. Throttled phone: 150 ms round trip, 1.6 Mbps, 4x slower CPU, median of 3 (`node scripts/ui-load.mjs`). Lighthouse 12.8.2, home, median of 3 (`node scripts/ui-lighthouse.mjs`). Local and live numbers differ for identical files, so compare within one harness. For v0.11 the live site measured: home usable 1212 ms, with a slow AI check 2718 ms; Lighthouse mobile 97, LCP 2.51 s.

| | v0.11 | after |
|---|---|---|
| Home usable | 1169 ms | 854 ms |
| Home usable, AI check takes 1.5 s | 2665 ms | 846 ms |
| Case link usable | 1378 ms | 1340 ms |
| Downloaded before home is usable | 77 KB | 52 KB |
| Lighthouse mobile: score, LCP | 96, 2.73 s | 96 to 97, 2.56 s |

## Live site (play.ainpm.in), before and after v0.11.1
| | v0.11 | v0.11.1 |
|---|---|---|
| Home usable | 1212 ms | 874 ms |
| Home usable, AI check takes 1.5 s | 2718 ms | 895 ms |
| Case link usable | 1405 ms | 1290 ms |
| Case link usable, AI check takes 1.5 s | 2741 ms | 1300 ms |
| Downloaded before home is usable | 78 KB | 52 KB |
| Lighthouse mobile: score, LCP | 97, 2.51 s | 98, 2.36 s |
| Lighthouse desktop: score, LCP | 100, 0.61 s | 100, 0.59 s |

## What changed
1. Home, the case desk and Settings are drawn without waiting for Chrome to say whether its AI is ready. `availability()` could hold the first render for up to 2 s. Until it answers, an interview counts as AI-voiced.
2. Each screen is downloaded when first needed. The rest are fetched once the page is idle. A loading screen shows only if an in-app screen takes over 150 ms.
3. The service worker stores every built file, ignores `Vary` on its own files, and starts after the page has loaded, so it no longer competes with the first paint. `node scripts/ui-offline.mjs` stops the server and opens every screen.
4. Inter and JetBrains Mono keep every character but only weights 400 to 900 (mono to 800): 89 KB to 69 KB (`scripts/limit-font-weights.py`). Source Serif is unchanged: its font file declares the Reserved Font Name 'Source' (its OFL text file omits the line), so we do not ship our own version of it. Trimming it too measured Lighthouse 97, 2.41 s and a case link at 1186 ms; that would need the trimmed copy renamed.
5. Both text fonts stay preloaded. Preloading the heading font only made home usable about 110 ms sooner (746 ms), but the body font then often arrived after the page was drawn and a line rewrapped, moving the sections 29 px (desktop CLS 0.022 in 2 of 6 Lighthouse runs). With both preloads: 0 in 8 of 8. Removing both: about 610 ms, with more shift. A font forced to arrive late still moves the text, as it did in v0.11.

## Known limits
- The loading bar sweeps for as long as a slow screen is downloading: a deliberate exception to DESIGN.md's rule against idle loops. It is still when motion is off.
- In a phone-width window of a browser that has the Prompt API, the AI controls wrap to a new row and push the page down.
- The `ignoreVary` change was needed by the local preview server (`Vary: Origin`). The live site sends `Vary: Accept-Encoding`.

## Not done
- A skeleton or spinner on first load: the static header already paints first and is the largest early element.
- Longer browser caching: GitHub Pages sends `max-age=600` for every file. The service worker covers repeat visits.
- Splitting the case text from the case list (about 23 KB compressed before home is usable). It is the next largest item, and a bigger change.
- Matched fallback font metrics, so that preloads could be dropped without text moving: possibly 100 to 250 ms; needs checking on each platform's fallback fonts.

## v0.12.1: the case desk no longer moves when the score font arrives
JetBrains Mono is not preloaded. A stand-in font made the score box 1 px wider or its parts a pixel taller, which could wrap the case heading and move the desk (24 to 26 px on desktop; the guide's bird left the header less room). Each score part is now sized from its length with a fixed line height. On wide screens the score box also stops at 470 px, so strikes and hints wrap inside it; before, at 1280 px they could stretch the header from 129 to 305 px. `node scripts/ui-shift.mjs` compares all seven cases at nine widths with and without the font. The text fonts, which are preloaded, can still move text if they arrive very late.
