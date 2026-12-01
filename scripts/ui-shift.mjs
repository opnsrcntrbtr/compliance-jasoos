// The score font is not preloaded, so it may arrive after the case desk is drawn. The desk must not move when it
// does: for every case and width, the header and the desk below it must sit the same with and without that font.
// A wider and a narrower stand-in are tried too, since stand-in fonts differ between computers.
//   npm run build && npx vite preview --port 4318 --strictPort   (in another shell)
//   node scripts/ui-shift.mjs [baseUrl]
import { chromium } from 'playwright-core';
import { readFileSync, readdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:4318/';
const ids = readdirSync('cases').filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(`cases/${f}`, 'utf8')).id);
const WIDTHS = [320, 412, 768, 1024, 1280, 1350, 1440, 1600, 1920];
const STAND_INS = { 'usual stand-in': '', 'wider stand-in': '.mchip { letter-spacing: .35px !important; }', 'narrower stand-in': '.mchip { letter-spacing: -.35px !important; }' };

const browser = await chromium.launch({ channel: 'chrome' });
let failed = 0, checked = 0;
async function layout(width, blocked, css) {
  const ctx = await browser.newContext({ viewport: { width, height: width <= 700 ? 700 : 940 }, serviceWorkers: 'block' });
  await ctx.route('https://api.play.ainpm.in/**', (r) => r.abort());
  if (blocked) await ctx.route(/jetbrains-mono/, (r) => r.abort());
  await ctx.addInitScript(() => { delete globalThis.LanguageModel; localStorage.setItem('cd-prefs-v1', '{"autoPost":false,"tutorialDone":true,"guideSeen":["start"]}'); });
  const page = await ctx.newPage();
  await page.goto(BASE);
  await page.waitForSelector('.case-card');
  const out = {};
  for (const id of ids) {
    await page.evaluate((h) => { location.hash = h; }, `#/case/${id}`);
    await page.waitForFunction((h) => location.hash === h && document.querySelector('.case-grid'), `#/case/${id}`);
    if (css) await page.addStyleTag({ content: css });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    out[id] = await page.evaluate(() => ({
      head: Math.round(document.querySelector('.case-head').getBoundingClientRect().height),
      desk: Math.round(document.querySelector('.case-grid').getBoundingClientRect().top),
      sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      // the score box with every part showing, as late in a hard case
      full: (() => {
        const parts = document.querySelector('.meter-parts'), before = [...parts.children];
        // sized and worded as the game does it (src/ui/case.ts)
        for (const t of ['-50 strikes', '-20 hints']) { const s = document.createElement('span'); s.className = 'mchip neg'; s.textContent = t; s.style.setProperty('--n', String(t.length)); parts.append(s); }
        const meter = document.querySelector('.meter').getBoundingClientRect();
        // a label must stay inside the score box, and its words inside the label (with the real font)
        const spill = [...parts.children].some((e) => {
          const words = document.createRange(); words.selectNodeContents(e);
          return e.getBoundingClientRect().right > meter.right + 0.5 || words.getBoundingClientRect().width > e.clientWidth - 12 + 1;
        });
        const head = Math.round(document.querySelector('.case-head').getBoundingClientRect().height);
        parts.replaceChildren(...before);
        return { spill, head };
      })(),
    }));
    await page.evaluate(() => { location.hash = '#/'; });
    await page.waitForSelector('.case-card');
  }
  await ctx.close();
  return out;
}

for (const width of WIDTHS) {
  const real = await layout(width, false, '');
  for (const [name, css] of Object.entries(STAND_INS)) {
    const standIn = await layout(width, true, css);
    for (const id of ids) {
      checked++;
      const a = real[id], b = standIn[id];
      if (a.head !== b.head || a.desk !== b.desk) { failed++; console.log(`FAIL ${width} ${id}, ${name}: header ${b.head} -> ${a.head} px, desk ${b.desk} -> ${a.desk} px`); }
    }
  }
  for (const id of ids) {
    if (real[id].sideways) { failed++; console.log(`FAIL ${width} ${id}: sideways scroll`); }
    if (real[id].full.spill) { failed++; console.log(`FAIL ${width} ${id}: a score part spills out of the score box`); }
  }
  const heights = ids.map((id) => real[id].head);
  console.log(`     ${width}: header heights ${heights.join(' ')} | with every score part ${ids.map((id) => real[id].full.head).join(' ')}`);
}
await browser.close();
console.log(failed ? `${failed} check(s) failed` : `The desk stays put when the score font arrives (${checked} comparisons).`);
process.exit(failed ? 1 : 0);
