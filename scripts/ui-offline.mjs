// Screens are downloaded only when needed, so this checks they still open offline after one visit, and that a
// slow download shows the loading screen. It starts its own preview server and then stops it: truly offline.
//   npm run build && node scripts/ui-offline.mjs
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';

const PORT = 4320, BASE = `http://localhost:${PORT}/`;
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
const stopServer = () => { try { process.kill(-server.pid); } catch { /* already stopped */ } };
const up = async () => fetch(BASE).then((r) => r.ok, () => false);
for (let i = 0; i < 50 && !(await up()); i++) await new Promise((r) => setTimeout(r, 200));

const browser = await chromium.launch({ channel: 'chrome' });
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? `  (${extra})` : ''}`); if (!ok) failed++; };
const context = async (opts = {}) => {
  const ctx = await browser.newContext(opts);
  await ctx.route('https://api.play.ainpm.in/**', (r) => r.abort());
  await ctx.addInitScript(() => { delete globalThis.LanguageModel; localStorage.setItem('cd-prefs-v1', '{"autoPost":false,"tutorialDone":true}'); });
  return ctx;
};
const SCREENS = [['', '.case-card'], ['#/case/guaranteed-return-bot', '.case-screen'], ['#/case/avatar-guru', '.case-screen'], ['#/leaderboard', 'h1'], ['#/profile', 'h1'], ['#/settings', '.settings-page'], ['#/voices', 'h1'], ['#/account', 'h1'], ['#/review', '.review-page']];

try {
  { // loading screen on a slow in-app download
    const ctx = await context({ serviceWorkers: 'block' });
    await ctx.route(/assets\/settings-.*\.js$/, async (r) => { await new Promise((res) => setTimeout(res, 1200)); await r.continue(); });
    const page = await ctx.newPage();
    await page.goto(BASE); await page.waitForSelector('.case-card');
    await page.evaluate(() => { location.hash = '#/settings'; });
    await page.waitForTimeout(500);
    check('a slow screen shows the loading screen', await page.locator('.loading-screen').isVisible());
    await page.waitForSelector('.settings-page', { timeout: 5000 });
    check('and is then replaced by the screen', (await page.locator('.loading-screen').count()) === 0);
    await page.evaluate(() => { location.hash = '#/'; }); await page.waitForSelector('.case-card');
    await page.evaluate(() => { location.hash = '#/settings'; location.hash = '#/'; }); await page.waitForTimeout(1800);
    check('a screen the player has left does not appear later', (await page.locator('.case-card').count()) > 0 && (await page.locator('.settings-page').count()) === 0);
    await ctx.close();
  }
  { // leaving before a slow download arrives, and before the loading screen is due
    const ctx = await context({ serviceWorkers: 'block' });
    await ctx.route(/assets\/settings-.*\.js$/, async (r) => { await new Promise((res) => setTimeout(res, 1200)); await r.continue(); });
    const page = await ctx.newPage();
    await page.goto(BASE); await page.waitForSelector('.case-card');
    await page.evaluate(() => { location.hash = '#/settings'; setTimeout(() => { location.hash = '#/'; }, 40); });
    for (const [when, wait] of [['while it is still downloading', 500], ['after it arrives', 1500]]) {
      await page.waitForTimeout(wait);
      check(`home stays on screen ${when}`, (await page.locator('.case-card').count()) > 0 && (await page.locator('.loading-screen, .settings-page').count()) === 0);
    }
    await ctx.close();
  }
  { // a screen that cannot be fetched
    const ctx = await context({ serviceWorkers: 'block' });
    await ctx.route(/assets\/case-.*\.js$/, (r) => r.abort());
    const page = await ctx.newPage();
    await page.goto(`${BASE}#/case/guaranteed-return-bot`); await page.waitForTimeout(1500);
    check('a screen that cannot load says so, with a way on', (await page.locator('h1').innerText()).includes('could not load') && (await page.getByRole('button', { name: 'Try again' }).count()) === 1);
    await ctx.close();
  }
  { // one visit, then no server at all
    const ctx = await context();
    const first = await ctx.newPage();
    await first.goto(BASE); await first.waitForSelector('.case-card');
    await first.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
    await first.waitForTimeout(2500);
    await first.close();
    stopServer();
    for (let i = 0; i < 50 && (await up()); i++) await new Promise((r) => setTimeout(r, 200));
    check('the server is really stopped', !(await up()));
    for (const [hash, selector] of SCREENS) {
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(BASE + hash).catch((e) => errors.push(e.message));
      const ok = await page.waitForSelector(selector, { timeout: 5000 }).then(() => true, () => false);
      const text = ok ? await page.locator('#app').innerText() : '';
      check(`offline: ${hash || 'home'}`, ok && !text.includes('could not load') && !errors.length, errors.join('; '));
      await page.close();
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  stopServer();
}
console.log(failed ? `${failed} check(s) failed` : 'All offline and loading checks passed.');
process.exit(failed ? 1 : 0);
