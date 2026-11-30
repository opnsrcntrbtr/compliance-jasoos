// Text contrast on the paper surfaces. Lighthouse does not judge text over background images, so this does.
// Each text element is measured against its nearest background colour, darkened where grain is painted over it,
// or else against darkened paper.
//   node scripts/ui-paper-contrast.mjs            production preview on 4318
//   node scripts/ui-paper-contrast.mjs --drafts   drafts preview on 4319 (practice, review and plain lines)
//   --probe   paints one label in a colour known to fail, to show the check can fail
// Exits 1 if any text is below 4.5:1. Requests other than to the preview are blocked.
import { chromium } from 'playwright-core';
import { readFileSync, readdirSync } from 'node:fs';

const drafts = process.argv.includes('--drafts');
const probe = process.argv.includes('--probe');
const BASE = drafts ? 'http://localhost:4319/' : 'http://localhost:4318/';
const CASE = JSON.parse(readFileSync(`cases/${readdirSync('cases').filter((f) => f.endsWith('.json')).sort()[0]}`, 'utf8'));
const PAPER = '.case-card, .card, .rail .folder, .rail .rule, .rule-card, .score-box .tally, .guide-bubble, .practice-card, .coach-card, .in-short';

const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) ? r.continue() : r.abort()));
await ctx.addInitScript(() => {
  delete globalThis.LanguageModel;
  if (localStorage.getItem('cd-prefs-v1')) return;
  localStorage.setItem('cd-prefs-v1', '{"autoPost":false,"tutorialDone":false,"readAloud":true}');
  // One solved and one closed case, so every stamp colour appears.
  localStorage.setItem('cd-progress-v1', JSON.stringify({ 'avatar-guru': { solved: false, score: 0, strikes: 3, hints: 0, at: '2026-01-02T10:00:00.000Z' }, 'consent-shortcut': { solved: true, score: 100, strikes: 0, hints: 0, at: '2026-01-03T10:00:00.000Z', submitted: 100 } }));
});
const page = await ctx.newPage();
const results = [];
const places = new Set();

async function scan(where) {
  if (probe) await page.addStyleTag({ content: '.case-card .case-no { color: #9a4d06 !important; }' });
  await page.waitForTimeout(250);
  const found = await page.evaluate((selector) => {
    const parse = (c) => c.match(/[\d.]+/g).map(Number);
    const lum = ([r, g, b]) => { const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const out = [];
    for (const surface of document.querySelectorAll(selector)) {
      for (const el of [surface, ...surface.querySelectorAll('*')]) {
        if (!el.getBoundingClientRect().width || el.closest('.visually-hidden') || el.matches(':disabled')) continue;
        if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        let own = null, grained = false;
        for (let n = el; n; n = n.parentElement) {
          const style = getComputedStyle(n), c = parse(style.backgroundColor);
          grained ||= style.backgroundImage.includes('feTurbulence');
          if (c[3] !== 0) { own = c; break; }
          if (n === surface) break;
        }
        // Grain is painted over the colour beneath it, so darken that colour to match (manila #efe4cc reads as about #e6dac0).
        const under = own && grained ? [own[0] * (230 / 239), own[1] * (218 / 228), own[2] * (192 / 204)] : own;
        const back = lum(under ?? [230, 218, 192]), fore = lum(parse(getComputedStyle(el).color));
        out.push([(Math.max(fore, back) + 0.05) / (Math.min(fore, back) + 0.05), `${surface.classList[0]} ${el.tagName}.${el.getAttribute('class') ?? ''} “${el.textContent.trim().slice(0, 30)}”`]);
      }
    }
    return out;
  }, PAPER);
  if (found.length) places.add(where);
  results.push(...found.map(([ratio, what]) => [ratio, `${where}: ${what}`]));
}
const quiet = () => page.waitForFunction(() => !document.querySelector('.msg.thinking') && !document.querySelector('.ask button').disabled);

await page.goto(BASE); await page.locator('.case-card').first().waitFor(); await scan('home');
await page.goto(`${BASE}#/case/${CASE.id}`); await page.locator('.guide-bubble').waitFor(); await scan('welcome');
await page.getByRole('button', { name: 'Show me around' }).click(); await page.locator('.coach-card').waitFor(); await scan('tour');
await page.getByRole('button', { name: 'Skip tour' }).click();
await page.evaluate(() => document.querySelectorAll('.rule').forEach((d) => { d.open = true; }));
for (let w = 0; w < CASE.witnesses.length; w++) {
  await page.getByRole('tab').nth(w).click();
  for (let i = 0; i < CASE.witnesses[w].script.length; i++) { await page.locator('.chip').nth(i).click(); await quiet(); }
}
await scan('case');
for (const id of CASE.solution.proof) await page.locator(`.card[data-id="${id}"] .pin`).click();
await scan('pinned');
await page.locator('.accuse-bar select').nth(0).selectOption(CASE.solution.culprit);
await page.locator('.accuse-bar select').nth(1).selectOption(CASE.solution.rule);
await page.locator('.accuse').click(); await page.locator('.debrief').waitFor();
// A drafts build may have plain lines before it has any practice material for this case.
const appears = (selector) => page.locator(selector).first().waitFor({ timeout: 4000 }).then(() => true, () => false);
const hasPractice = drafts && await appears('.practice input');
if (hasPractice) {
  await scan('linking tip');
  while (await page.locator('.practice input[type=radio]').count()) {
    await page.locator('.practice input[type=radio]').first().check(); await page.getByRole('button', { name: 'Check' }).click(); await scan('linking');
    const next = page.getByRole('button', { name: 'Next card' });
    if (await next.count()) await next.click(); else { await page.getByRole('button', { name: 'Continue' }).click(); break; }
  }
}
await page.getByRole('button', { name: 'Skip to the file' }).click(); await scan('results');
if (hasPractice) {
  await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('cd-learning-v1')); for (const c of Object.values(r.cases)) c.finishedAt = '2026-01-05T10:00:00.000Z'; localStorage.setItem('cd-learning-v1', JSON.stringify(r)); });
  await page.goto(BASE); await page.locator('.review-card').waitFor(); await scan('home review');
  await page.goto(`${BASE}#/review`); await page.locator('.review-page input').first().waitFor();
  await page.locator('.review-page input').nth(1).check(); await page.getByRole('button', { name: 'Check' }).click(); await scan('review');
}
await browser.close();

results.sort((a, b) => a[0] - b[0]);
const low = results.filter(([ratio]) => ratio < 4.5);
if (drafts && !hasPractice) console.log(`No practice material for ${CASE.id} in this build: practice and review screens were not measured.`);
console.log(`${results.length} text elements on paper (${[...places].join(', ')}); below 4.5:1: ${low.length}; lowest ${results[0]?.[0].toFixed(2)}`);
if (low.length) { console.log([...new Set(low.map(([r, w]) => `${r.toFixed(2)} ${w}`))].slice(0, 15).join('\n')); process.exit(1); }
if (!results.length) { console.log('Nothing was measured: the check is broken.'); process.exit(1); }
