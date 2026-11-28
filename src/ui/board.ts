import { CASES, caseOfWeek } from '../content';
import { fetchBoard, API, type Board, type BoardRow } from '../leaderboard';
import { loadProfile } from '../store';
import { rankFor } from '../engine/codename';
import { h, fill } from './dom';
import { nameCell } from './league-page';
import { getMe } from '../account';

type Tab = 'total' | 'week' | 'cases' | 'leagues';

/** The shared leaderboard: overall, this week, and a podium per case. Codenames only. */
export async function renderBoard(root: HTMLElement, onExit: () => void, onProfile: () => void): Promise<void> {
  const me = loadProfile().codename;
  let tab: Tab = 'total';
  const tabs = h('div', { class: 'seg', role: 'tablist', 'aria-label': 'Leaderboards' });
  const body = h('div', { class: 'board-body', 'aria-live': 'polite' });
  const youCard = h('section', { class: 'you-card', 'aria-label': 'Your standing' });

  const row = (r: BoardRow, overall: boolean) => h('li', { class: r.codename === me ? 'me' : '' },
    h('span', { class: `pos ${r.rank <= 3 ? `medal m${r.rank}` : ''}` }, `#${r.rank}`),
    nameCell(r, me),
    overall ? h('span', { class: 'title muted small' }, rankFor(r.score).title) : h('span', {}),
    h('span', { class: 'clean-mark', title: overall ? `${r.clean} clean solve${r.clean === 1 ? '' : 's'}` : r.clean ? 'Clean solve' : '' }, overall ? (r.clean ? `✦ ${r.clean}` : '') : r.clean ? '✦ clean' : ''),
    h('span', { class: 'pts' }, `${r.score}`),
  );

  const drawYou = (b: Board, label: string) => {
    if (!b.me) {
      youCard.replaceChildren(h('p', { class: 'muted small' }, `${me}: not on the ${label} board yet. Solve a case and your best score posts automatically.`));
      return;
    }
    const list = [...b.rows, ...b.around];
    const above = list.find((x) => x.rank === b.me!.rank - 1);
    youCard.replaceChildren(
      h('div', {}, h('p', { class: 'kicker' }, `You · ${label}`), h('p', { class: 'you-rank' }, `#${b.me.rank}`, h('span', { class: 'muted small' }, ` of ${b.count}`))),
      h('div', {}, h('strong', {}, me), h('p', { class: 'muted small' }, `${b.me.score} points`),
        h('p', { class: 'small' }, above ? `${above.score - b.me.score + 1} points to pass ${above.codename}` : 'Top of the board. Hold it.')),
      h('button', { class: 'btn ghost small', type: 'button', onclick: onProfile }, 'Your profile'),
    );
  };

  const drawList = async (board: 'total' | 'week') => {
    body.replaceChildren(h('p', { class: 'muted' }, 'Opening the ledger…'));
    const b = await fetchBoard(board, 25, me);
    const label = board === 'week' ? 'this week' : 'all-time';
    if (b.error) { body.replaceChildren(h('p', { class: 'feedback bad' }, `The leaderboard is not reachable right now (${b.error}). Your scores are safe on this device and will post later.`)); youCard.replaceChildren(); return; }
    drawYou(b, label);
    if (!b.rows.length && board !== 'week') { body.replaceChildren(h('p', { class: 'muted' }, 'No scores yet. Solve a case to open the ledger.')); return; }
    const showAround = b.around.length > 0;
    let cowBox: HTMLElement | null = null;
    if (board === 'week') {
      const cow = caseOfWeek();
      const cb = await fetchBoard('week', 5, me, cow.id);
      cowBox = h('section', { class: 'cow-board' }, h('p', { class: 'kicker' }, `★ Case of the week · ${cow.title}`),
        cb.rows.length ? h('ol', { class: 'ledger' }, ...cb.rows.map((r) => row(r, false))) : h('p', { class: 'muted small' }, 'No solves on the featured case yet this week.'));
    }
    fill(body, cowBox,
      board === 'week' ? h('p', { class: 'muted small' }, `Week ${b.week}: best score per case this week, summed. Resets Monday 00:00 IST.`) : h('p', { class: 'muted small' }, 'Best score per case, summed across all cases.'),
      b.rows.length ? h('ol', { class: 'ledger' }, ...b.rows.map((r) => row(r, true))) : h('p', { class: 'muted' }, `No scores yet this week (${b.week}). Be the first.`),
      showAround ? h('p', { class: 'gap muted small', 'aria-hidden': 'true' }, '⋯') : null,
      showAround ? h('ol', { class: 'ledger' }, ...b.around.map((r) => row(r, true))) : null,
    );
  };

  const drawCases = async () => {
    body.replaceChildren(h('p', { class: 'muted' }, 'Pulling the case files…'));
    const boards = await Promise.all(CASES.map((c) => fetchBoard(c.id, 3, me)));
    if (boards.every((b) => b.error)) { body.replaceChildren(h('p', { class: 'feedback bad' }, `The leaderboard is not reachable right now (${boards[0].error}).`)); return; }
    youCard.replaceChildren(h('p', { class: 'muted small' }, 'Top three per case. ✦ marks a clean solve: no wrong accusations, no hints.'));
    body.replaceChildren(h('div', { class: 'podiums' }, ...CASES.map((c, i) => {
      const b = boards[i];
      const step = (r: BoardRow | undefined, place: number) => h('div', { class: `step p${place}` },
        h('span', { class: 'who' }, r ? r.codename : '—'),
        h('span', { class: 'pts' }, r ? `${r.score}${r.clean ? ' ✦' : ''}` : ''),
        h('span', { class: 'block' }, String(place)));
      return h('article', { class: 'podium-card' },
        h('p', { class: 'case-no' }, `Case ${String(c.number).padStart(2, '0')}`),
        h('h3', {}, c.title),
        h('div', { class: 'podium' }, step(b.rows[1], 2), step(b.rows[0], 1), step(b.rows[2], 3)),
        h('p', { class: 'muted small' }, b.me ? `You: #${b.me.rank} of ${b.count} (${b.me.score})` : b.count ? `${b.count} on the board` : 'No solves yet'));
    })));
  };

  const drawLeagues = async () => {
    const acct = await getMe(true);
    youCard.replaceChildren(h('p', { class: 'muted small' }, 'Compete with LinkedIn connections in private leagues you share by invite link.'));
    if (!acct.enabled) { body.replaceChildren(h('p', { class: 'muted' }, 'Leagues open once Sign in with LinkedIn is switched on.')); return; }
    if (!acct.signedIn) { body.replaceChildren(h('p', {}, 'Sign in with LinkedIn to create or join a league.'), h('a', { class: 'btn li-btn', href: '#/account' }, 'Sign in with LinkedIn')); return; }
    const ls = acct.leagues ?? [];
    body.replaceChildren(ls.length ? h('ul', { class: 'league-list' }, ...ls.map((l) => h('li', {}, h('div', {}, h('strong', {}, l.name), h('span', { class: 'muted small' }, ` · ${l.members} members`)), h('a', { class: 'btn small', href: `#/league/${l.id}` }, 'Open board')))) : h('p', { class: 'muted' }, 'No leagues yet.'),
      h('a', { class: 'btn ghost small', href: '#/account' }, 'Create or manage leagues'));
  };

  const draw = () => {
    tabs.replaceChildren(...([['total', 'All-time'], ['week', 'This week'], ['cases', 'Case podiums'], ['leagues', 'Leagues']] as [Tab, string][]).map(([id, label]) =>
      h('button', { role: 'tab', type: 'button', 'aria-selected': id === tab ? 'true' : 'false', onclick: () => { tab = id; draw(); } }, label)));
    void (tab === 'cases' ? drawCases() : tab === 'leagues' ? drawLeagues() : drawList(tab));
  };

  root.replaceChildren(h('main', { class: 'leaderboard' },
    h('button', { class: 'btn ghost', type: 'button', onclick: onExit }, '← Case files'),
    h('p', { class: 'kicker' }, 'The ledger'),
    h('h1', {}, 'Leaderboard'),
    h('p', { class: 'lede' }, 'Every score is replayed on the server with the game’s own rules before it counts, so impossible scores are refused. That proves a score is possible, not that nobody looked up an answer, and hints are self-reported.'),
    tabs, youCard, body,
    h('p', { class: 'muted small' }, `Codenames only; no names, emails or free text are stored. Server: ${API.replace('https://', '')}.`),
  ));
  draw();
}
