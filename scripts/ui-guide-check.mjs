// Behaviour check for the guide on the production preview (4318), with a stand-in for the on-device model.
//   node scripts/ui-guide-check.mjs [screenshotDir]
// It cannot judge real Gemini Nano answers or hear speech; those need a person with desktop Chrome.
import { chromium } from 'playwright-core';
import { readFileSync, readdirSync, mkdirSync } from 'node:fs';

const BASE = 'http://localhost:4318/';
const out = process.argv[2];
if (out) mkdirSync(out, { recursive: true });
const cases = readdirSync('cases').filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(`cases/${f}`, 'utf8')));
const [A, B] = cases;
const browser = await chromium.launch({ channel: 'chrome' });
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? `  (${extra})` : ''}`); if (!ok) failed++; };

async function open({ width = 1280, prefs = {}, model = null, motion = 'no-preference' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: width <= 700 ? 700 : 800 }, reducedMotion: motion });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) ? r.continue() : r.abort()));
  await ctx.addInitScript(({ model, prefs }) => {
    delete globalThis.LanguageModel;
    if (model) {
      globalThis.__prompts = [];
      const session = () => ({ prompt: async (input) => { globalThis.__prompts.push(input); return JSON.stringify({ line: model.line, topic: 'how-to-play' }); }, clone: async () => session(), destroy: () => {} });
      globalThis.LanguageModel = { availability: async () => model.availability, create: async () => session() };
    }
    if (!localStorage.getItem('cd-prefs-v1')) localStorage.setItem('cd-prefs-v1', JSON.stringify({ autoPost: false, useNano: Boolean(model), ...prefs }));
  }, { model, prefs });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return { ctx, page, errors };
}
const go = async (page, hash) => { await page.goto(BASE + hash); await page.waitForTimeout(900); };
const bubble = (page) => page.locator('.guide-bubble');
const text = async (page) => ((await bubble(page).count()) ? bubble(page).innerText() : '');
const shot = async (page, name) => { if (out) await page.screenshot({ path: `${out}/${name}.png` }); };

for (const width of [320, 768, 1280]) {
  const { ctx, page, errors } = await open({ width });
  await go(page, `#/case/${A.id}`);
  check(`${width}: welcome is open on the first case`, (await text(page)).includes('show you around'));
  const birds = page.locator('.guide-open:visible');
  const box = await birds.first().boundingBox();
  check(`${width}: one bird, top left`, (await birds.count()) === 1 && box.x < width / 3 && box.y < 120, JSON.stringify(box));
  const head = await page.locator('.case-head').boundingBox();
  if (width === 320) check('320: header under a quarter of the screen', head.height < 175, `${Math.round(head.height)} px`);
  else check(`${width}: header height`, head.height < 200, `${Math.round(head.height)} px`);
  check(`${width}: no sideways scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  check(`${width}: bird hops when speaking`, (await birds.first().evaluate((e) => getComputedStyle(e).animationName)).includes('hop'));
  await shot(page, `welcome-${width}`);
  await page.getByRole('button', { name: "I'll explore" }).click();
  await go(page, '#/'); await go(page, `#/case/${B.id}`);
  check(`${width}: no start line straight after a welcome`, (await bubble(page).count()) === 0);
  check(`${width}: no page errors`, !errors.length, errors.join('; '));
  await ctx.close();
}

{ // a player who had the old tour: the start line opens, stays until dismissed or acted on
  const { ctx, page, errors } = await open({ prefs: { tutorialDone: true } });
  await go(page, `#/case/${A.id}`);
  check('start line opens for a player who had the tour', (await text(page)).includes('Question a witness first'));
  check('start line does not take focus', await page.evaluate(() => !document.activeElement?.closest('.guide-panel')));
  await shot(page, 'start-1280');
  await go(page, '#/'); await go(page, `#/case/${B.id}`);
  check('start line returns until the player acts', (await text(page)).includes('Question a witness first'));
  await page.locator('.chips button').first().click(); await page.waitForTimeout(2500);
  check('asking a question closes it', !(await text(page)).includes('Question a witness first'));
  await go(page, '#/'); await go(page, `#/case/${A.id}`);
  check('and it does not return', (await bubble(page).count()) === 0);
  check('no page errors', !errors.length, errors.join('; '));
  await ctx.close();
}
{
  const { ctx, page } = await open({ prefs: { tutorialDone: true } });
  await go(page, `#/case/${A.id}`); await page.keyboard.press('Escape'); await go(page, '#/'); await go(page, `#/case/${B.id}`);
  check('Escape dismisses the start line for good', (await bubble(page).count()) === 0);
  await ctx.close();
}
for (const [name, opts] of [['reduced motion', { motion: 'reduce' }], ['motion switched off', { prefs: { motion: false, tutorialDone: true } }]]) {
  const { ctx, page } = await open(opts);
  await go(page, `#/case/${A.id}`);
  check(`${name}: the bird is still`, (await page.locator('.guide-open').first().evaluate((e) => getComputedStyle(e).animationName)) === 'none');
  await ctx.close();
}

const openMenu = async (page) => { await page.locator('.guide-open:visible').click(); await page.waitForTimeout(900); };
{
  const { ctx, page } = await open({ prefs: { tutorialDone: true, guideSeen: ['start'] } });
  await go(page, `#/case/${A.id}`); await openMenu(page);
  check('no model: no question box', (await page.locator('.guide-ask').count()) === 0);
  await ctx.close();
}
for (const [availability, useNano] of [['unavailable', true], ['downloadable', true], ['available', false]]) {
  const { ctx, page } = await open({ model: { availability, line: 'x' }, prefs: { useNano, tutorialDone: true, guideSeen: ['start'] } });
  await go(page, `#/case/${A.id}`); await openMenu(page);
  check(`model ${availability}, AI ${useNano ? 'on' : 'off'}: no question box`, (await page.locator('.guide-ask').count()) === 0);
  await ctx.close();
}
const ask = async (page, q) => { await page.getByLabel(/about how to play/).fill(q); await page.locator('.guide-ask button').click(); await page.waitForTimeout(900); };
for (const width of [320, 1280]) {
  const { ctx, page, errors } = await open({ width, model: { availability: 'available', line: 'Press a card to pin it.' }, prefs: { tutorialDone: true, guideSeen: ['start'] } });
  await go(page, `#/case/${A.id}`); await openMenu(page);
  check(`${width}: question box appears`, (await page.locator('.guide-ask').count()) === 1);
  await shot(page, `ask-menu-${width}`);
  await ask(page, 'How do I keep a clue?');
  const t = await text(page);
  check(`${width}: AI answer is shown and labelled`, t.includes('Press a card to pin it.') && t.includes('It can be wrong'));
  check(`${width}: can ask again`, (await page.locator('.guide-ask').count()) === 1);
  check(`${width}: focus stays in the question box after an answer`, await page.evaluate(() => document.activeElement?.id === 'guide-q'));
  // Text contrast inside the bubble, which the paper contrast script cannot reach without a model.
  const low = await page.evaluate(() => {
    const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const manila = getComputedStyle(document.documentElement).getPropertyValue('--manila').trim().match(/\w\w/g).map((x) => parseInt(x, 16)).join(',');
    return [...document.querySelectorAll('.guide-note, .guide-ask label, .guide-ask input')].map((el) => {
      const own = getComputedStyle(el).backgroundColor;
      const bg = lum(own === 'rgba(0, 0, 0, 0)' ? manila : own), fg = lum(getComputedStyle(el).color);
      return { what: el.className || el.tagName, ratio: Math.round(((Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05)) * 100) / 100 };
    });
  });
  check(`${width}: AI note, label and input are readable`, low.length === 3 && low.every((x) => x.ratio >= 4.5), JSON.stringify(low));
  check(`${width}: no sideways scroll with the box`, await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  await shot(page, `ask-answer-${width}`);
  const sent = await page.evaluate(() => globalThis.__prompts.length);
  await ask(page, `Is ${A.witnesses[0].name.split(' ')[0]} guilty?`);
  check(`${width}: a question naming someone never reaches the model`, (await page.evaluate(() => globalThis.__prompts.length)) === sent && (await text(page)).includes('only help with how to play'));
  check(`${width}: no page errors`, !errors.length, errors.join('; '));
  await ctx.close();
}
{
  const { ctx, page } = await open({ model: { availability: 'available', line: `Look at ${A.suspects[0].name}.` }, prefs: { tutorialDone: true, guideSeen: ['start'] } });
  await go(page, `#/case/${A.id}`); await openMenu(page); await ask(page, 'Can I get a hint?');
  const t = await text(page);
  check('a reply naming a suspect is replaced by written help, unlabelled', !t.includes(A.suspects[0].name) && t.includes('A hint costs 10 points') && !t.includes('can be wrong'), t.replace(/\s+/g, ' '));
  await ctx.close();
}
// Read aloud: a fake speech engine records which voice each line was given.
const fakeSpeech = () => {
  globalThis.__spoken = [];
  const voices = [{ name: 'Google US English', lang: 'en-US', localService: false, default: false, voiceURI: 'g' }, { name: 'Samantha', lang: 'en-US', localService: true, default: true, voiceURI: 's' }];
  let current = null;
  globalThis.SpeechSynthesisUtterance = function (text) { this.text = text; };
  Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => voices, speak: (u) => { current = u; globalThis.__spoken.push({ text: u.text, voice: u.voice.name }); setTimeout(() => u.onstart?.(), 10); setTimeout(() => { if (current === u) u.onend?.(); }, 1200); }, cancel: () => { current = null; }, addEventListener() {}, removeEventListener() {} } });
};
const AUDIO = { readAloud: true, googleVoices: true, autoRead: true };
const voiceOf = (page, part) => page.evaluate((p) => globalThis.__spoken.filter((x) => x.text.includes(p)).pop()?.voice, part);
for (const [consent, expected] of [[true, 'Google US English'], [false, 'Samantha']]) {
  const { ctx, page, errors } = await open({ prefs: { ...AUDIO, googleGuide: consent } });
  await ctx.addInitScript(fakeSpeech);
  await go(page, '#/'); await page.locator('.case-card').first().click(); await page.waitForTimeout(900);
  check(`welcome, guide consent ${consent}: read by ${expected}`, (await voiceOf(page, 'I’m Rimjha')) === expected, String(await voiceOf(page, 'I’m Rimjha')));
  check('the bubble has a Listen control', (await bubble(page).locator('.listen').count()) === 1);
  check('no page errors', !errors.length, errors.join('; '));
  await ctx.close();
}
{
  const { ctx, page, errors } = await open({ prefs: { ...AUDIO, googleGuide: true, tutorialDone: true } });
  await ctx.addInitScript(fakeSpeech);
  await go(page, '#/'); await page.locator('.case-card').first().click(); await page.waitForTimeout(900);
  check('after a click, the start line is read on the device', (await voiceOf(page, 'New case')) === 'Samantha', String(await voiceOf(page, 'New case')));
  await page.waitForTimeout(4000);
  await openMenu(page); await page.getByRole('button', { name: 'What do I do now?' }).click(); await page.waitForTimeout(600);
  check('the next-step line stays on the device', (await voiceOf(page, 'questioning a witness')) === 'Samantha');
  await openMenu(page); await page.getByRole('button', { name: 'What is this screen?' }).click(); await page.waitForTimeout(600);
  check('screen help may use the Google voice', (await voiceOf(page, 'case file and rule book')) === 'Google US English', String(await voiceOf(page, 'case file and rule book')));
  check('no page errors', !errors.length, errors.join('; '));
  await ctx.close();
}
{ // a direct load has had no click yet: nothing is read and no failure is reported
  const { ctx, page } = await open({ prefs: { tutorialDone: true, readAloud: true, autoRead: true } });
  await go(page, `#/case/${A.id}`);
  check('direct load: no failure message', !(await text(page)).includes('stopped before finishing'));
  await ctx.close();
}
await browser.close();
console.log(failed ? `${failed} check(s) failed` : 'All guide checks passed.');
process.exit(failed ? 1 : 0);
