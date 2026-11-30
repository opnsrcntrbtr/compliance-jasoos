import { fetchBoard, type BoardRow } from '../leaderboard';
import { getLeague, getMe, joinLeague, leagueLink, signInUrl, syncCodename } from '../account';
import { loadProfile } from '../store';
import { rankFor } from '../engine/codename';
import { h, fill } from './dom';
import { liButton } from './account-page';

export function nameCell(r: BoardRow, me: string): HTMLElement {
  return h('span', { class: 'name' },
    r.picture ? h('img', { class: 'avatar', src: r.picture, alt: '', referrerpolicy: 'no-referrer', width: 24, height: 24, loading: 'lazy' }) : null,
    r.name ?? r.codename,
    r.name ? h('span', { class: 'muted small' }, ` · ${r.codename}`) : null,
    r.verified ? h('span', { class: 'li-mark', title: 'Signed in with LinkedIn' }, '✓ LinkedIn') : null,
    r.codename === me ? h('span', { class: 'you' }, ' you') : null);
}

/** A private league: invite page for newcomers, ranked board for members. */
export async function renderLeague(root: HTMLElement, id: string, onExit: () => void, go: (hash: string) => void): Promise<void> {
  const main = h('main', { class: 'leaderboard' });
  root.replaceChildren(main);
  const status = h('p', { class: 'small', role: 'status' });
  // Every state has a heading and a way back, including while the server has not answered.
  const head = () => [h('button', { class: 'btn ghost', type: 'button', onclick: onExit }, '← Case files'), h('p', { class: 'kicker' }, 'Private league')];
  fill(main, ...head(), h('h1', {}, 'Opening the league…'));
  let info: Awaited<ReturnType<typeof getLeague>>;
  try { info = await getLeague(id); } catch (e) {
    fill(main, ...head(), h('h1', {}, 'League not available'),
      h('p', { class: 'feedback bad' }, `This league could not be opened (${(e as Error).message}). Check the invite link, or try again later.`),
      h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => void renderLeague(root, id, onExit, go) }, 'Try again')));
    root.querySelector('h1')?.setAttribute('tabindex', '-1');
    return;
  }
  const me = await getMe(true);
  const codename = loadProfile().codename;

  const join = h('button', { class: 'btn', type: 'button' }, `Join ${info.name}`);
  join.addEventListener('click', async () => {
    join.disabled = true;
    try { await syncCodename(me); await joinLeague(id); go(`#/league/${id}?joined=1`); void renderLeague(root, id, onExit, go); }
    catch (e) { status.textContent = (e as Error).message; join.disabled = false; }
  });
  const cta = info.joined ? null : me.signedIn ? join : me.enabled ? liButton(`Sign in with LinkedIn to join`, signInUrl('basic', `#/league/${id}`)) : h('p', { class: 'muted' }, 'Leagues open once Sign in with LinkedIn is switched on.');

  const b = await fetchBoard('league', 100, codename, undefined, id);
  const rows = b.rows ?? [];
  const copy = h('button', { class: 'btn ghost small', type: 'button' }, 'Copy invite link');
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(leagueLink(id)); status.textContent = 'Invite link copied. Paste it in a LinkedIn post or message to your connections.'; } catch { status.textContent = leagueLink(id); } });
  const inviteText = `Join my Compliance Jasoos league: spot how AI features break real Indian rules, and see who ranks first. ${leagueLink(id)}`;
  const copyMsg = h('button', { class: 'btn ghost small', type: 'button' }, 'Copy invite message');
  copyMsg.addEventListener('click', async () => { try { await navigator.clipboard.writeText(inviteText); status.textContent = 'Invite message copied.'; } catch { status.textContent = inviteText; } });

  fill(main,
    ...head(),
    h('h1', {}, info.name),
    h('p', { class: 'lede' }, `${info.members} member${info.members === 1 ? '' : 's'}${info.ownerFirst ? ` · started by ${info.ownerFirst}` : ''}. All-time points, best score per case.`),
    cta,
    info.joined ? h('div', { class: 'actions' }, copy, copyMsg) : null,
    rows.length ? h('ol', { class: 'ledger' }, ...rows.map((r) => h('li', { class: r.codename === codename ? 'me' : '' },
      h('span', { class: `pos ${r.rank <= 3 ? `medal m${r.rank}` : ''}` }, `#${r.rank}`),
      nameCell(r, codename),
      h('span', { class: 'title muted small' }, rankFor(r.score).title),
      h('span', { class: 'clean-mark' }, r.clean ? `✦ ${r.clean}` : ''),
      h('span', { class: 'pts' }, `${r.score}`)))) : h('p', { class: 'muted' }, b.error ? `Board not reachable (${b.error}).` : 'No members yet.'),
    status,
  );
}
