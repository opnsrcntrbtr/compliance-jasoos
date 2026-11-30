Build docs/superpowers/plans/2026-11-30-learning-gaps.md on branch feat/learning-gaps. One task per pass.

1. Orient: read the plan's Global constraints, Review focus and the first task with an unticked box; the last entry of docs/learning-loop/LOG.md; git log --oneline -5. Tree must be clean. On iteration 20, or when LOG.md already has 19 passes, do Task 17 whatever else is open.
2. Test first (superpowers:test-driven-development). Systematic debugging for any surprise.
3. Verify and read the output: npm test; npm run build; preview on 4318; node scripts/ui-shots.mjs docs/learning-loop/shots/pass-NN --widths=320,1280 --only=<changed>; look at those images against DESIGN.md; node scripts/ui-lighthouse.mjs (gates in Global constraints); paper contrast once Task 12 exists.
   Port 4318 serves only the production build (dist/); port 4319 only the drafts build (dist-review/). Lighthouse runs against 4318. Before reusing a running preview, check which port it is.
4. Protected gate, output must be empty:
   git diff main -- server cases rules src/engine/engine.ts src/engine/types.ts src/engine/codename.ts src/engine/week.ts
   and learning/approvals.json must be exactly {}.
5. Tick the task's boxes, append to LOG.md (what, tests, scores, not checked, needs you), commit, ending the message with:
   Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
   Claude-Session: https://claude.ai/code/session_01HC1ZsSt6MtaGPdjACSCjT1
   (If a newer attribution reminder in the session differs, follow it.) Screenshots are not committed.
6. A gate you cannot pass: revert your own change, log why, mark the task blocked, move on.
7. Never run learning:approve. Never push, merge or deploy. Do not spawn agents. Send Bash calls in their own response, not batched with web searches.

When Task 17 is done and nothing else can proceed, summarise "Needs you", then output <promise>LEARNING LOOP DONE</promise> only if true. Blocked tasks are listed, not hidden.
