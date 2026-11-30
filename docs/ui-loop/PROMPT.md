UI polish loop for Compliance Jasoos, on branch feat/ui-polish. Do exactly ONE backlog item this pass.

1. Orient: read docs/ui-loop/BACKLOG.md, the last entry of docs/ui-loop/LOG.md and `git log --oneline -5`. Confirm the branch is feat/ui-polish and the tree is clean (if a previous pass left work, finish or revert only your own work first). Read DESIGN.md. Pick the top `[ ]` item. On loop iteration 20, or if the passes in LOG.md already number 19, skip to the finish steps (item 20 and the last paragraph) whatever else is open.
2. Change: make that one change. Tokens and styles in src/styles.css; SVG in src/ui/art.ts (reuse s() and seed()). For any behaviour change write a failing Vitest in tests/ first. If a bug appears, use systematic debugging.
3. Verify, and read the output:
   - `npm test` and `npm run build`
   - preview on port 4318: reuse it if `curl -sI http://localhost:4318/` answers, else `npx vite preview --port 4318 --strictPort` in the background
   - `node scripts/ui-shots.mjs docs/ui-loop/shots/pass-NN --only=<changed screens> --widths=320,1280` (overflow and page-error checks run on every screen). Look only at the changed screens' images.
   - `node scripts/ui-lighthouse.mjs` (median of 3). Gates: accessibility 100; performance no more than 2 below baseline (mobile 96, desktop 100); mobile LCP no more than 0.2 s above 2.73 s; CLS under 0.1. Lighthouse covers the home page only, so for other screens also check contrast of any new colour pair, focus visibility and keyboard order.
   - if the change moves: also run the screenshots with `--motion=on`, and check reduced motion and the .no-motion class.
4. Review the screenshots against DESIGN.md (design-review or website-design:review-page checklist). Do it yourself in this session; do not spawn agents. Fix what it finds or log it.
5. Commit only your files: `ui: <item>`. Append to docs/ui-loop/LOG.md: pass number, item, what changed, test and Lighthouse numbers before and after, screenshot paths, anything not checked. Mark the item `[x]` or `[?]`. Commit that with the change. Screenshots under shots/ are not committed. End each commit message with these two lines:
   Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
   Claude-Session: https://claude.ai/code/session_01HC1ZsSt6MtaGPdjACSCjT1
   (If a newer attribution reminder in the session differs, follow it.)
6. If a gate fails and you cannot fix it in this pass, revert your change, log why, mark the item `[?]`, add it to "Needs you".
7. Anything needing human judgement (taste, copy tone, screen reader check, real-device check) goes in "Needs you"; move on.

Send each Bash command in its own response, not batched with WebSearch or Agent calls: auto mode has refused batched calls.

Rules: no remote fonts, images, CDNs, analytics or new network calls. No copied art or layouts. Never use innerHTML. UI copy states no law outside rules/rules.json; do not edit rules/, cases/, src/engine/ scoring, or server/. Dark theme only. Never push, merge or deploy.

When no `[ ]` items remain: publish a before/after screenshot sheet as a private Artifact, summarise "Needs you", then output <promise>UI LOOP DONE</promise>. Output that promise only when it is true.
