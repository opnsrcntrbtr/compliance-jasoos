import { CASES } from '../content';
import { fetchBoard, API } from '../leaderboard';
import { loadProfile } from '../store';
import { rankFor } from '../engine/codename';
import { h } from './dom';

/** The shared leaderboard: overall and per case. Codenames only. */
export async function renderBoard(root: HTMLElement, onExit: () => void): Promise<void> {
  const me = loadProfile().codename;
  const tabs = h('div', { class: 'tabs board-tabs', role: 'tablist', 'aria-label': 'Leaderboards' });
  const table = h('div', { class: 'board-table', 'aria-live': 'polite' });
  const boards = [{ id: 'total', label: 'Overall' }, ...CASES.map((c) => ({ id: c.id, label: `Case ${String(c.number).padStart(2, '0')}` }))];
  let current = 'total';

  const draw = async () => {
    tabs.replaceChildren(...boards.map((b) => h('button', { role: 'tab', type: 'button', 'aria-selected': b.id === current ? 'true' : 'false', onclick: () => { current = b.id; void draw(); } }, b.label)));
    table.replaceChildren(h('p', { class: 'muted' }, 'Opening the ledger…'));
    const { rows, error } = await fetchBoard(current);
    if (error) { table.replaceChildren(h('p', { class: 'feedback bad' }, `The leaderboard is not reachable right now (${error}). Your scores are safe on this device.`)); return; }
    if (!rows.length) { table.replaceChildren(h('p', { class: 'muted' }, 'No scores yet. Solve a case and submit yours to open the ledger.')); return; }
    table.replaceChildren(h('ol', { class: 'ledger' }, ...rows.map((r) => h('li', { class: r.codename === me ? 'me' : '' },
      h('span', { class: 'pos' }, `#${r.rank}`),
      h('span', { class: 'name' }, r.codename, r.codename === me ? h('span', { class: 'you' }, ' (you)') : null),
      current === 'total' ? h('span', { class: 'title muted small' }, rankFor(r.score).title) : h('span', {}),
      h('span', { class: 'pts' }, `${r.score}`),
    ))));
  };

  root.replaceChildren(h('main', { class: 'leaderboard' },
    h('button', { class: 'btn ghost', type: 'button', onclick: onExit }, '← Case files'),
    h('p', { class: 'kicker' }, 'The ledger'),
    h('h1', {}, 'Leaderboard'),
    h('p', { class: 'lede' }, 'Best score per case, summed for the overall board. Each submitted score is replayed on the server with the same rules as the game, so impossible scores are refused. That proves a score is possible, not that nobody looked up an answer.'),
    tabs, table,
    h('p', { class: 'muted small' }, `Codenames only; no names, emails or free text are stored. Server: ${API.replace('https://', '')}.`),
  ));
  await draw();
}
