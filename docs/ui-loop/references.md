# UI references (gathered 30 Nov 2026)

Patterns only. No art, layout, code or look is copied. "Free to view" is not "free to ship": nothing from these sources is shipped.

## Asked-for sites
| Source | What it is | Reuse terms found | What we take |
|---|---|---|---|
| [vp0.com](https://vp0.com/) | Free iOS screen designs written for AI coding agents | Homepage: "free to browse, use, and share"; no formal licence page found | Only the habit of naming tokens by role. No dark-noir values shown. |
| [pixlpin.com](https://pixlpin.com/) | Inspiration library of creators' screenshots | None found; work belongs to its creators | Nothing concrete. Its pages showed no tokens. |

Only the pages the fetcher could reach were read (home, how-it-works, MCP page).

## Investigation-game patterns
| Source (search summary; page not read in full) | Pattern | Fit |
|---|---|---|
| [Shadows of Doubt devblog](https://www.moddb.com/news/shadows-of-doubt-devblog-4-case-folders-cork-boards) | Case folders and a cork board as the working surface | Board should feel like one surface, not a card list |
| [Staffordshire detective prototype report](https://gradex.staffs.ac.uk/wp-content/uploads/2026/05/5755_Detective-Prototype-Development-Report.pdf) | Separate "explore" and "think" spaces; unlabelled clues are hard to identify | Keep board and chat distinct; name every card |
| [Case Closed dev notes](https://iphantomg.itch.io/case-closed) | Scrollable card bodies blocked dragging | We keep pin buttons; no drag |
| [GameSpot on Obra Dinn](https://gamespot.com/reviews/return-of-the-obra-dinn-review-the-good-ship/1900-6417017/) | The in-game book gives every tool, then trusts the player | Case file, rules and evidence one step apart |
| [GCores analysis](https://www.gcores.com/articles/104386) | When progress is hard to judge, the game signals it in steps | Show how much has been found. Never reveal which cards are proof. |
| [Game UI Database](https://www.creativebloq.com/3d/video-game-design/game-ui-database-20-is-the-ultimate-free-reference-tool-for-game-designers) | Free screen library for manual browsing | For the user's own comparison; not browsed here |

Searches found no useful interface analysis of Orwell or Papers, Please, and no free noir evidence-board asset pack.

## Learning UX
- A 2026 *Computers in Human Behavior* study ([PDF](https://research-portal.uu.nl/ws/portalfiles/portal/277804433/1-s2.0-S0747563225003097-main.pdf)), as summarised by search: points and progress bars raised motivation, not learning or delayed recall. So: no new points or badges; spend effort on readable, specific feedback.
- Learning design stays as set in `reports/Compliance Jasoos enhancement research.md` (commit, explain, retrieve). This loop changes presentation, not teaching or scoring.

## Texture
[SVG feTurbulence](https://tympanus.net/codrops/2019/02/19/svg-filter-effects-creating-texture-with-feturbulence/) makes grain in the browser with no image file. We write our own filter. A static layer needs `pointer-events: none` and must not reduce text contrast.
