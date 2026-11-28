import './styles.css';
import { CASES } from './content';
import { renderHome } from './ui/home';
import { renderCase } from './ui/case';
import { renderBoard } from './ui/board';
import { renderProfile } from './ui/profile';
import { renderSettings } from './ui/settings';
import { postPending } from './leaderboard';
import { loadPrefs } from './store';

const root = document.getElementById('app')!;

const home = () => (location.hash = '#/');
const board = () => (location.hash = '#/leaderboard');
const profile = () => (location.hash = '#/profile');
const settings = () => (location.hash = '#/settings');
const openCase = (id: string) => (location.hash = `#/case/${id}`);

function route(): void {
  document.body.classList.toggle('no-motion', !loadPrefs().motion);
  if (location.hash.startsWith('#/leaderboard')) { window.scrollTo(0, 0); void renderBoard(root, home, profile); return; }
  if (location.hash.startsWith('#/profile')) { window.scrollTo(0, 0); void renderProfile(root, home, openCase, board); return; }
  if (location.hash.startsWith('#/settings')) { window.scrollTo(0, 0); void renderSettings(root, home); return; }
  const m = location.hash.match(/^#\/case\/([\w-]+)/);
  const c = m ? CASES.find((x) => x.id === m[1]) : undefined;
  window.scrollTo(0, 0);
  if (!c) { void renderHome(root, openCase, board, profile, settings); return; }
  const i = CASES.indexOf(c);
  const next = CASES[i + 1];
  void renderCase(root, c, home, next ? () => (location.hash = `#/case/${next.id}`) : null, board);
}

window.addEventListener('hashchange', route);
route();
// Post any best scores that did not reach the leaderboard last time (for example, while offline).
void postPending();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => { /* offline play is optional */ });
}
