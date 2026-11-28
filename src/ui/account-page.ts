import { createLeague, deleteAccount, getMe, leaveLeague, leagueLink, setDisplay, signInUrl, signOut, syncCodename } from '../account';
import { h, fill, announce } from './dom';

const ERR: Record<string, string> = {
  cancelled: 'Sign-in was cancelled on LinkedIn. Nothing was shared.',
  expired: 'That sign-in link expired. Please try again.',
  linkedin: 'LinkedIn did not complete the sign-in. Please try again.',
  unavailable: 'Sign in with LinkedIn is not switched on yet.',
};

export function liButton(label: string, href: string): HTMLAnchorElement {
  return h('a', { class: 'btn li-btn', href }, label);
}

/** Account: sign in with LinkedIn, choose how you appear, posting permission, leagues, sign out, delete. */
export async function renderAccount(root: HTMLElement, onExit: () => void, go: (hash: string) => void): Promise<void> {
  const params = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const main = h('main', { class: 'settings-page account-page' });
  root.replaceChildren(main);
  const status = h('p', { class: 'small', role: 'status' });
  const head = [h('button', { class: 'btn ghost', type: 'button', onclick: onExit }, '← Case files'), h('p', { class: 'kicker' }, 'Account'), h('h1', {}, 'Sign in with LinkedIn')];
  fill(main, ...head, h('p', { class: 'muted' }, 'Checking…'));
  const me = await getMe(true);
  const error = params.get('error');

  if (!me.enabled) {
    fill(main, ...head, h('section', { class: 'panel' }, h('p', {}, 'Signing in with LinkedIn is optional and is being switched on. You can play, score and use the leaderboard with your codename meanwhile.')));
    return;
  }

  if (!me.signedIn) {
    fill(main, ...head,
      error ? h('p', { class: 'callout small' }, ERR[error] ?? 'Sign-in did not finish.') : null,
      h('section', { class: 'panel li-intro' },
        h('h2', {}, 'Optional. Your codename still works.'),
        h('div', { class: 'two' },
          h('div', {}, h('strong', {}, 'What you get'), h('ul', { class: 'small' },
            h('li', {}, 'Your LinkedIn name and photo on leaderboards, if you choose'),
            h('li', {}, 'Private leagues: invite connections with a link and compete'),
            h('li', {}, 'Post your case file to LinkedIn in one click (asked separately, only when you post)'),
            h('li', {}, 'Your scores on every device'))),
          h('div', {}, h('strong', {}, 'What the game never does'), h('ul', { class: 'small' },
            h('li', {}, 'Read your connections, messages or email'),
            h('li', {}, 'Post anything without you pressing Publish'),
            h('li', {}, 'Show your name unless you turn it on'),
            h('li', {}, 'Keep your data after you delete your account')))),
        liButton('Sign in with LinkedIn', signInUrl('basic', '#/account')),
        h('p', { class: 'muted small' }, 'LinkedIn shares your name and profile photo (OpenID Connect: openid, profile). You can delete your account here at any time. ', h('a', { href: 'privacy.html', target: '_blank', rel: 'noopener' }, 'Privacy')),
      ));
    return;
  }

  // Signed in: make sure this device's codename is tied to the account.
  let codeNote: HTMLElement | null = null;
  try { await syncCodename(me); } catch (e) { codeNote = h('p', { class: 'callout small' }, `Could not link your codename: ${(e as Error).message}. Pick a new codename in Settings, then come back.`); }
  const fresh = await getMe(true);

  if (fresh.display === 'pending' || params.get('welcome')) {
    const next = params.get('next');
    const choose = async (d: 'name' | 'codename') => { await setDisplay(d); announce(d === 'name' ? 'Your name will show on leaderboards' : 'You will keep your codename'); go(next ? `#/${next}` : '#/account'); };
    fill(main, ...head.slice(0, 2), h('h1', {}, `Welcome, ${fresh.first || 'detective'}`),
      h('section', { class: 'panel consent' },
        h('h2', {}, 'How should you appear on leaderboards?'),
        h('div', { class: 'choice-grid' },
          h('button', { class: 'choice', type: 'button', onclick: () => void choose('name') },
            fresh.picture ? h('img', { src: fresh.picture, alt: '', referrerpolicy: 'no-referrer', width: 48, height: 48 }) : null,
            h('strong', {}, fresh.name ?? ''), h('span', { class: 'muted small' }, 'Show my LinkedIn name and photo')),
          h('button', { class: 'choice', type: 'button', onclick: () => void choose('codename') },
            h('span', { class: 'choice-mono' }, fresh.codename ?? 'Codename'), h('span', { class: 'muted small' }, 'Keep my codename; stay anonymous'))),
        h('p', { class: 'muted small' }, 'You can change this or delete your account at any time. Under India’s DPDP Act your name is personal data: it is used only to label your scores, and only if you choose it.'),
      ));
    return;
  }

  const leagues = fresh.leagues ?? [];
  const leagueList = h('ul', { class: 'league-list' }, ...leagues.map((l) => h('li', {},
    h('div', {}, h('strong', {}, l.name), h('span', { class: 'muted small' }, ` · ${l.members} member${l.members === 1 ? '' : 's'}`)),
    h('div', { class: 'actions' },
      h('button', { class: 'btn small', type: 'button', onclick: () => go(`#/league/${l.id}`) }, 'Open'),
      h('button', { class: 'btn ghost small', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(leagueLink(l.id)); status.textContent = 'Invite link copied. Share it in a LinkedIn post or message.'; } catch { status.textContent = leagueLink(l.id); } } }, 'Copy invite link'),
      h('button', { class: 'btn ghost small', type: 'button', onclick: async () => { await leaveLeague(l.id); void renderAccount(root, onExit, go); } }, 'Leave')))));
  const create = h('button', { class: 'btn small', type: 'button' }, 'Create a league');
  create.addEventListener('click', async () => {
    create.disabled = true;
    try { const l = await createLeague(); go(`#/league/${l.id}`); } catch (e) { status.textContent = (e as Error).message; create.disabled = false; }
  });

  let armed = false;
  const del = h('button', { class: 'btn ghost small danger', type: 'button' }, 'Delete my account');
  del.addEventListener('click', async () => {
    if (!armed) { armed = true; del.textContent = 'Click again: erase name, photo, posting permission and league memberships'; return; }
    await deleteAccount(); announce('Account deleted'); void renderAccount(root, onExit, go);
  });
  const out = h('button', { class: 'btn ghost small', type: 'button' }, 'Sign out on this device');
  out.addEventListener('click', async () => { await signOut(); void renderAccount(root, onExit, go); });

  const showName = h('input', { type: 'checkbox', role: 'switch', ...(fresh.display === 'name' ? { checked: true } : {}) });
  showName.addEventListener('change', async () => { await setDisplay(showName.checked ? 'name' : 'codename'); status.textContent = showName.checked ? 'Your name now shows on leaderboards.' : 'Leaderboards now show your codename.'; });

  fill(main, ...head.slice(0, 2), h('h1', {}, 'Your account'),
    codeNote,
    h('section', { class: 'panel me-card' },
      fresh.picture ? h('img', { class: 'me-photo', src: fresh.picture, alt: '', referrerpolicy: 'no-referrer', width: 64, height: 64 }) : null,
      h('div', {}, h('strong', {}, fresh.name ?? ''), h('p', { class: 'muted small' }, `Codename: ${fresh.codename ?? '—'} · signed in with LinkedIn`))),
    h('section', { class: 'panel' },
      h('h2', {}, 'Privacy'),
      h('label', { class: 'setting' }, h('span', {}, h('strong', {}, 'Show my LinkedIn name and photo on leaderboards'), h('span', { class: 'muted small' }, 'Off: your codename shows instead.')), showName),
      h('div', { class: 'setting' }, h('span', {}, h('strong', {}, 'Post to LinkedIn'), h('span', { class: 'muted small' }, fresh.canPost ? 'Allowed. The game posts only when you press Publish on the post screen.' : 'Not allowed yet. You will be asked the first time you post.')),
        fresh.canPost ? h('span', { class: 'ok small' }, 'Allowed') : liButton('Allow posting', signInUrl('post', '#/account')))),
    h('section', { class: 'panel' },
      h('h2', {}, 'Leagues'),
      h('p', { class: 'muted small' }, 'LinkedIn does not let games read your connections, so leagues work by invite link: share yours in a post or a message, and connections who join appear on your league board.'),
      leagues.length ? leagueList : h('p', { class: 'muted small' }, 'No leagues yet.'),
      h('div', { class: 'actions' }, create)),
    h('section', { class: 'panel' }, h('div', { class: 'actions' }, out, del)),
    status,
  );
}
