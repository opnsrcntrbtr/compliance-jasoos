import './styles.css';
import { CASES } from './content';
import { renderHome } from './ui/home';
import { postPending } from './leaderboard';
import { loadPractice } from './learning/bundle';
import { loadPrefs } from './store';
import { focusHeading, h } from './ui/dom';

const root = document.getElementById('app')!;

const home = () => (location.hash = '#/');
const board = () => (location.hash = '#/leaderboard');
const profile = () => (location.hash = '#/profile');
const settings = () => (location.hash = '#/settings');
const openCase = (id: string) => (location.hash = `#/case/${id}`);

/** A screen loaded on demand could not be fetched (offline before it was ever cached, or an old tab after a release). */
function notLoaded(): void {
  root.replaceChildren(h('main', { class: 'debrief' },
    h('button', { class: 'btn ghost', type: 'button', onclick: home }, '← Case files'),
    h('h1', {}, 'This screen could not load'),
    h('p', {}, 'It needs a connection the first time. Reload once you are online.'),
    h('button', { class: 'btn', type: 'button', onclick: () => location.reload() }, 'Try again')));
}

// Everything but the home page is downloaded when first needed. Once home is idle they are all fetched ahead,
// so opening a screen is normally instant.
const SCREENS = {
  case: () => Promise.all([import('./ui/case'), loadPractice()]).then(([m]) => m),
  board: () => import('./ui/board'),
  profile: () => import('./ui/profile'),
  settings: () => import('./ui/settings'),
  voices: () => import('./ui/voices-page'),
  account: () => import('./ui/account-page'),
  league: () => import('./ui/league-page'),
  post: () => import('./ui/post-page'),
  review: () => import('./ui/review-page'),
};

let visit = 0; // a screen that arrives after the player has moved on is dropped
const SLOW_MS = 150;

/** Loads a screen's code, showing a loading screen only if that is slow, then draws it. */
function show<K extends keyof typeof SCREENS>(name: K, draw: (m: Awaited<ReturnType<(typeof SCREENS)[K]>>) => void | Promise<void>): Promise<void> {
  const mine = visit;
  // On the first load the page's own "Loading" shell is already up.
  const slow = mine > 1 ? setTimeout(() => { if (mine === visit) root.replaceChildren(loadingScreen()); }, SLOW_MS) : undefined;
  return (SCREENS[name]() as Promise<Awaited<ReturnType<(typeof SCREENS)[K]>>>).then(
    (m) => { clearTimeout(slow); if (mine === visit) { window.scrollTo(0, 0); return draw(m); } },
    () => { clearTimeout(slow); if (mine === visit) notLoaded(); });
}

const loadingScreen = () => h('main', { class: 'loading-screen' },
  h('p', { role: 'status' }, 'Opening the file…'), h('div', { class: 'loading-bar', 'aria-hidden': 'true' }));

function route(): Promise<void> {
  visit++;
  document.body.classList.toggle('no-motion', !loadPrefs().motion);
  const go = (hash: string) => { location.hash = hash; };
  if (location.hash.startsWith('#/leaderboard')) return show('board', (m) => m.renderBoard(root, home, profile));
  if (location.hash.startsWith('#/profile')) return show('profile', (m) => m.renderProfile(root, home, openCase, board));
  if (location.hash.startsWith('#/account')) return show('account', (m) => m.renderAccount(root, home, go));
  const lg = location.hash.match(/^#\/league\/([\w-]{8})/);
  if (lg) return show('league', (m) => m.renderLeague(root, lg[1], home, go));
  const pp = location.hash.match(/^#\/post\/([\w-]+)/);
  if (pp) return show('post', (m) => m.renderPost(root, pp[1], home));
  if (location.hash.startsWith('#/voices')) return show('voices', (m) => m.renderVoices(root, home));
  if (location.hash.startsWith('#/review')) return show('review', (m) => m.renderReview(root, home));
  if (location.hash.startsWith('#/settings')) return show('settings', (m) => m.renderSettings(root, home));
  const found = location.hash.match(/^#\/case\/([\w-]+)/);
  const c = found ? CASES.find((x) => x.id === found[1]) : undefined;
  if (!c) { window.scrollTo(0, 0); return renderHome(root, openCase, board, profile, settings); }
  const next = CASES[CASES.indexOf(c) + 1];
  return show('case', (m) => m.renderCase(root, c, home, next ? () => (location.hash = `#/case/${next.id}`) : null, board));
}

// In-app navigation moves focus to the new screen; the first page load leaves it alone.
window.addEventListener('hashchange', () => void route().then(() => focusHeading(root)));
void route();
// Post any best scores that did not reach the leaderboard last time (for example, while offline).
void (async () => {
  // Signed in with LinkedIn? Tie this device's codename to the account (or adopt the account's) before posting.
  try { const { getMe, syncCodename } = await import('./account'); const m = await getMe(); if (m.signedIn) await syncCodename(m); } catch { /* optional */ }
  await postPending();
})();

// After the page has loaded: fetch the other screens ahead, and start offline storage. Neither competes with the first paint.
const whenIdle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1500));
const afterLoad = (fn: () => void) => (document.readyState === 'complete' ? whenIdle(fn) : window.addEventListener('load', () => whenIdle(fn), { once: true }));
afterLoad(() => {
  for (const fetchScreen of Object.values(SCREENS)) void fetchScreen().catch(() => undefined); // a failure shows when the screen is opened
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then((reg) => reg.update()).catch(() => { /* offline play is optional */ });
  }
});
