import './styles.css';
import { CASES } from './content';
import { renderHome } from './ui/home';
import { renderCase } from './ui/case';
import { renderBoard } from './ui/board';
import { renderProfile } from './ui/profile';
import { renderSettings } from './ui/settings';
import { renderVoices } from './ui/voices-page';
import { postPending } from './leaderboard';
import { renderAccount } from './ui/account-page';
import { renderLeague } from './ui/league-page';
import { renderPost } from './ui/post-page';
import { loadPrefs } from './store';
import { focusHeading, h } from './ui/dom';

const root = document.getElementById('app')!;

const home = () => (location.hash = '#/');
const board = () => (location.hash = '#/leaderboard');
const profile = () => (location.hash = '#/profile');
const settings = () => (location.hash = '#/settings');
const openCase = (id: string) => (location.hash = `#/case/${id}`);

/** A screen loaded on demand could not be fetched (offline before it was ever cached). */
function notLoaded(): void {
  root.replaceChildren(h('main', { class: 'debrief' },
    h('button', { class: 'btn ghost', type: 'button', onclick: home }, '← Case files'),
    h('h1', {}, 'Review could not load'),
    h('p', {}, 'It needs a connection the first time.'),
    h('button', { class: 'btn', type: 'button', onclick: () => location.reload() }, 'Try again')));
}

function route(): Promise<void> {
  document.body.classList.toggle('no-motion', !loadPrefs().motion);
  if (location.hash.startsWith('#/leaderboard')) { window.scrollTo(0, 0); return Promise.resolve(renderBoard(root, home, profile)); }
  if (location.hash.startsWith('#/profile')) { window.scrollTo(0, 0); return Promise.resolve(renderProfile(root, home, openCase, board)); }
  const go = (hash: string) => { location.hash = hash; };
  if (location.hash.startsWith('#/account')) { window.scrollTo(0, 0); return Promise.resolve(renderAccount(root, home, go)); }
  const lg = location.hash.match(/^#\/league\/([\w-]{8})/);
  if (lg) { window.scrollTo(0, 0); return Promise.resolve(renderLeague(root, lg[1], home, go)); }
  const pp = location.hash.match(/^#\/post\/([\w-]+)/);
  if (pp) { window.scrollTo(0, 0); return Promise.resolve(renderPost(root, pp[1], home)); }
  if (location.hash.startsWith('#/voices')) { window.scrollTo(0, 0); return Promise.resolve(renderVoices(root, home)); }
  if (location.hash.startsWith('#/review')) { window.scrollTo(0, 0); return import('./ui/review-page').then((m) => m.renderReview(root, home), () => notLoaded()); }
  if (location.hash.startsWith('#/settings')) { window.scrollTo(0, 0); return Promise.resolve(renderSettings(root, home)); }
  const m = location.hash.match(/^#\/case\/([\w-]+)/);
  const c = m ? CASES.find((x) => x.id === m[1]) : undefined;
  window.scrollTo(0, 0);
  if (!c) return Promise.resolve(renderHome(root, openCase, board, profile, settings));
  const i = CASES.indexOf(c);
  const next = CASES[i + 1];
  return renderCase(root, c, home, next ? () => (location.hash = `#/case/${next.id}`) : null, board);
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

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then((reg) => reg.update()).catch(() => { /* offline play is optional */ });
}
