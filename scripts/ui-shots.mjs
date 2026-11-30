// Screenshot harness for UI work. Drives every screen of a running preview build with system Chrome.
//   npm run build && npx vite preview --port 4318 --strictPort   (in another shell)
//   node scripts/ui-shots.mjs <outDir> [--only=home,case] [--widths=320,768,1280] [--motion=on]
// --sample says the drafts preview was built from the sample material, so review screens exist.
// --drafts shoots the drafts preview (LEARNING_DRAFTS=1 npm run build:review; npx vite preview --outDir dist-review --port 4319 --strictPort).
// Ports are fixed: 4318 serves only the production build, 4319 only the drafts build.
// Every request that is not to the preview server is blocked, so a scripted solve can never
// post to the real leaderboard. On-device AI is absent in headless Chrome, so witnesses use the script.
import { chromium } from 'playwright-core';
import { readFileSync, readdirSync, mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args.find((a) => !a.startsWith('--')) ?? 'ui-shots';
const opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
const drafts = args.includes('--drafts');
const BASE = opt('base', drafts ? 'http://localhost:4319/' : 'http://localhost:4318/');
const widths = opt('widths', '320,768,1280').split(',').map(Number);
const motion = opt('motion', 'off') === 'on' ? 'no-preference' : 'reduce';
const only = opt('only', '')?.split(',').filter(Boolean);
const want = (name) => !only.length || only.includes(name);

const file = readdirSync('cases').filter((f) => f.endsWith('.json')).sort()[0];
const CASE = JSON.parse(readFileSync(`cases/${file}`, 'utf8'));
const settled = (p) => p.waitForTimeout(500);

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const problems = [];

// Works through whatever practice steps the drafts build offers, shooting each after it is checked.
async function finishStep(page, shot) {
  let first = true;
  while (await page.locator('.practice input[type=radio]').count()) {
    await page.locator('.practice input[type=radio]').first().check();
    await page.getByRole('button', { name: 'Check' }).click();
    if (first) { await shot(page, 'link-step'); first = false; }
    const next = page.getByRole('button', { name: 'Next card' });
    if (await next.count()) await next.click(); else { await page.getByRole('button', { name: 'Continue' }).click(); break; }
  }
  const boxes = page.locator('.practice input[type=checkbox]');
  if (await boxes.count()) {
    await boxes.nth(0).check(); await boxes.nth(2).check();
    await page.getByRole('button', { name: 'Check' }).click(); await shot(page, 'fixes-step');
  }
}

for (const width of widths) {
  const phone = width <= 700;
  const open = async (prefs) => {
    const ctx = await browser.newContext({ viewport: { width, height: phone ? 700 : 800 }, reducedMotion: motion });
    await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) ? r.continue() : r.abort()));
    // Headless Chrome exposes the Prompt API but availability() can hang there; remove it so screens render.
    await ctx.addInitScript(() => { delete globalThis.LanguageModel; });
    await ctx.addInitScript((p) => localStorage.setItem('cd-prefs-v1', JSON.stringify(p)), { autoPost: false, useNano: false, ...prefs });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => problems.push(`${width}: ${e.message}`));
    return { ctx, page };
  };
  const shot = async (page, name) => {
    await settled(page);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) problems.push(`${width} ${name}: scrolls sideways by ${over}px`);
    if (want(name)) await page.screenshot({ path: `${out}/${name}-${width}.png`, fullPage: true });
  };
  const visit = async (page, hash) => { await page.goto(`${BASE}${hash}`, { waitUntil: 'load' }); };

  // First-run tour.
  { const { ctx, page } = await open({ tutorialDone: false });
    await visit(page, `#/case/${CASE.id}`); await page.locator('.guide-bubble').waitFor(); await shot(page, 'tutorial');
    await page.getByRole('button', { name: 'Show me around' }).click(); await page.locator('.coach-card').waitFor(); await shot(page, 'tour-step');
    await page.getByRole('button', { name: 'Skip tour' }).click(); await page.locator('.guide-open:visible').click(); await shot(page, 'guide-menu'); await ctx.close(); }

  const { ctx, page } = await open({ tutorialDone: true });
  await visit(page, ''); await page.locator('.case-card').first().waitFor(); await shot(page, 'home');
  for (const [name, hash] of [['settings', '#/settings'], ['profile', '#/profile'], ['leaderboard', '#/leaderboard'], ['account', '#/account'], ['league', '#/league/abcdefgh']]) {
    await visit(page, hash); await page.locator('#app h1').first().waitFor({ timeout: 4000 }).catch(() => problems.push(`${width} ${name}: no heading after 4s`)); await shot(page, name);
  }

  // Play case 1: ask every written question, pin the proof, accuse.
  await visit(page, `#/case/${CASE.id}`); await page.locator('.case-screen').waitFor(); await shot(page, 'case-start');
  // The rule book with its first rule open (where a plain line appears when a case has them all).
  if (phone) await page.locator('.pane-tabs button', { hasText: 'Case file' }).click();
  await page.locator('.rail .rule summary').first().click(); await shot(page, 'rule-plain');
  if (phone) await page.locator('.pane-tabs button', { hasText: 'Witnesses' }).click();
  const pane = async (label) => { if (phone) await page.locator('.pane-tabs button', { hasText: label }).click(); };
  await pane('Witnesses');
  for (let w = 0; w < CASE.witnesses.length; w++) {
    await page.getByRole('tab').nth(w).click();
    for (let i = 0; i < CASE.witnesses[w].script.length; i++) {
      await page.locator('.chip').nth(i).click();
      await page.waitForFunction(() => !document.querySelector('.msg.thinking') && !document.querySelector('.ask button').disabled);
    }
  }
  await shot(page, 'case-chat');
  await pane('Evidence');
  for (const id of CASE.solution.proof) await page.locator(`.card[data-id="${id}"] .pin`).click();
  await shot(page, 'case-board');
  await pane('Case file'); await shot(page, 'case-rail');
  await page.locator('.accuse-bar select').nth(0).selectOption(CASE.solution.culprit);
  await page.locator('.accuse-bar select').nth(1).selectOption(CASE.solution.rule);
  await page.locator('.accuse').click();
  await page.locator('.debrief').waitFor(); await shot(page, 'debrief-reflect');
  if (drafts && await page.locator('.practice-stage .practice').first().waitFor({ timeout: 4000 }).then(() => true, () => false)) {
    await finishStep(page, shot);
  }
  await page.getByRole('button', { name: 'Skip to the file' }).click();
  // Share slides load lazily; force them in so full-page shots are not blank boxes.
  await page.evaluate(() => Promise.all([...document.querySelectorAll('.slides img')].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })));
  await shot(page, 'debrief-full');
  await ctx.close();

  // Reviews (drafts build only): a case finished long ago, so its first review is due.
  if (drafts && readdirSync('learning/cases').includes(`${CASE.id}.json`) || args.includes('--sample')) {
    const { ctx, page } = await open({ tutorialDone: true });
    await ctx.addInitScript((id) => { if (!localStorage.getItem('cd-learning-v1')) localStorage.setItem('cd-learning-v1', JSON.stringify({ v: 1, cases: { [id]: { finishedAt: '2026-01-05T10:00:00.000Z', steps: [{ at: '2026-01-07T10:00:00.000Z', questionId: 'seed', choice: 0 }] } } })); }, CASE.id);
    await visit(page, ''); await page.locator('.review-card').waitFor(); await shot(page, 'home-review-due');
    await visit(page, '#/review'); await page.locator('.review-page .practice').waitFor();
    await page.locator('.review-page input[type=radio]').nth(1).check(); await page.getByRole('button', { name: 'Check' }).click(); await shot(page, 'review');
    await ctx.close();
  }

  // Most desktop Chrome players see the "model can be downloaded" home, with the wake button.
  { const { ctx, page } = await open({ tutorialDone: true, useNano: true });
    await ctx.addInitScript(() => { globalThis.LanguageModel = { availability: async () => 'downloadable' }; });
    await visit(page, ''); await page.locator('.case-card').first().waitFor(); await shot(page, 'home-ai-downloadable'); await ctx.close(); }
}

await browser.close();
console.log(problems.length ? `PROBLEMS:\n${problems.join('\n')}` : 'All screens rendered, no sideways scroll, no page errors.');
