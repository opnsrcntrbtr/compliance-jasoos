import './styles.css';
import { CASES } from './content';
import { renderHome } from './ui/home';
import { renderCase } from './ui/case';

const root = document.getElementById('app')!;

function route(): void {
  const m = location.hash.match(/^#\/case\/([\w-]+)/);
  const c = m ? CASES.find((x) => x.id === m[1]) : undefined;
  window.scrollTo(0, 0);
  if (!c) { void renderHome(root, (id) => (location.hash = `#/case/${id}`)); return; }
  const i = CASES.indexOf(c);
  const next = CASES[i + 1];
  void renderCase(root, c, () => (location.hash = '#/'), next ? () => (location.hash = `#/case/${next.id}`) : null);
}

window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => { /* offline play is optional */ });
}
