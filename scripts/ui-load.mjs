// Load timing on a throttled phone profile (150 ms round trip, 1.6 Mbps, 4x slower CPU), median of 3 runs.
//   npm run build && npx vite preview --port 4318 --strictPort   (in another shell)
//   node scripts/ui-load.mjs [baseUrl]
// "usable" is when the screen's real content is on the page: the case folders, or the case desk.
// Compare numbers only within one server: a local preview and the live site differ with identical files.
// The leaderboard API is blocked. "slow AI" stands in for desktop Chrome, whose availability() can take seconds.
import { chromium } from 'playwright-core';

const BASE = process.argv[2] ?? 'http://localhost:4318/';
const browser = await chromium.launch({ channel: 'chrome' });
const RUNS = 3;

async function load(hash, aiDelay) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, serviceWorkers: 'block' });
  await ctx.route('https://api.play.ainpm.in/**', (r) => r.abort());
  await ctx.addInitScript((aiDelay) => {
    delete globalThis.LanguageModel;
    if (aiDelay) globalThis.LanguageModel = { availability: () => new Promise((r) => setTimeout(() => r(aiDelay.answer), aiDelay.ms)) };
    const t = (window.__t = { usable: 0, lcp: 0, cls: 0 });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { t.lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) t.cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
    new MutationObserver(() => { if (!t.usable && document.querySelector('.case-card, .case-screen')) t.usable = performance.now(); }).observe(document, { childList: true, subtree: true });
  }, aiDelay);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(BASE + hash, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__t.usable, null, { timeout: 20000 });
  const startKB = await page.evaluate(() => {
    const done = performance.getEntriesByType('resource').filter((e) => e.responseEnd <= window.__t.usable);
    return (done.reduce((n, e) => n + e.transferSize, 0) + performance.getEntriesByType('navigation')[0].transferSize) / 1024;
  });
  await page.waitForTimeout(3500);
  const r = await page.evaluate(() => ({ fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime, ...window.__t, totalKB: performance.getEntriesByType('resource').reduce((n, e) => n + e.transferSize, performance.getEntriesByType('navigation')[0].transferSize) / 1024 }));
  await ctx.close();
  return { ...r, startKB, errors };
}

const median = (xs) => xs.sort((a, b) => a - b)[1];
for (const [name, hash, aiDelay] of [['home', '', 0], ['home, slow AI', '', { ms: 1500, answer: 'unavailable' }], ['home, slow AI offers', '', { ms: 1500, answer: 'downloadable' }], ['case link', '#/case/guaranteed-return-bot', 0], ['case link, slow AI', '#/case/guaranteed-return-bot', { ms: 1500, answer: 'unavailable' }]]) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) runs.push(await load(hash, aiDelay));
  const m = (k) => median(runs.map((r) => r[k]));
  const errors = runs.flatMap((r) => r.errors);
  console.log(`${name.padEnd(20)} FCP ${Math.round(m('fcp'))}  LCP ${Math.round(m('lcp'))}  usable ${Math.round(m('usable'))} ms  CLS ${m('cls').toFixed(3)}  KB before usable ${m('startKB').toFixed(0)}, after 3.5 s ${m('totalKB').toFixed(0)}${errors.length ? `  ERRORS ${errors.join('; ')}` : ''}`);
}
await browser.close();
