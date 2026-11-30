import { CASES, caseOfWeek } from '../content';
import { fetchBoard } from '../leaderboard';
import { unposted } from '../store';
import { legacy, loadPrefs, loadProgress, loadProfile, rerollCodename, savePrefs, totalScore } from '../store';
import { rankFor, rankInitials, MEANINGS } from '../engine/codename';
import { MAX_CASE_SCORE } from '../engine/engine';
import { cityMap } from './art';
import { downloadNano, knownAvailability, nanoAvailability, type Availability } from '../ai/nano';
import { h, announce } from './dom';
import { loadPractice } from '../learning/bundle';
import { reviewsNow } from '../learning/due';

const STATUS: Record<Availability, string> = {
  available: 'Gemini Nano is ready on this device. Witnesses answer in their own words.',
  downloadable: 'Gemini Nano can be downloaded once (it needs 22 GB of free disk space and an unmetered connection). Until then witnesses use written answers.',
  downloading: 'Gemini Nano is downloading. Witnesses use written answers until it is ready.',
  unavailable: 'Gemini Nano is not available on this device. Every case still plays with written answers.',
  checking: 'Chrome has not yet said whether its built-in AI is ready. Cases play with written answers until it does.',
  unsupported: 'This browser has no built-in AI. Every case still plays with written answers; use Chrome 148+ on desktop for live witnesses.',
};

export async function renderHome(root: HTMLElement, open: (caseId: string) => void, openBoard: () => void, openProfile: () => void, openSettings: () => void): Promise<void> {
  const progress = loadProgress();
  const prefs = loadPrefs();
  const light = h('span', { class: 'light off', 'aria-hidden': 'true' });
  const statusText = h('span', {}, 'Checking for Chrome’s built-in AI…');
  const bar = h('div', { class: 'progress', hidden: true }, h('div', { class: 'progress-fill' }));
  const wake = h('button', { class: 'btn ghost', type: 'button' }, 'Wake the witnesses');
  wake.addEventListener('click', async () => {
    wake.disabled = true;
    bar.hidden = false;
    statusText.textContent = 'Downloading Gemini Nano. You can start a case meanwhile.';
    try {
      const ok = await downloadNano((f) => { (bar.firstChild as HTMLElement).style.width = `${Math.round(f * 100)}%`; });
      statusText.textContent = ok ? STATUS.available : 'Download finished but the model is not ready yet. Try again in a minute.';
      light.className = `light ${ok ? 'on' : 'off'}`;
      announce(statusText.textContent);
    } catch (e) {
      statusText.textContent = `Could not start the download: ${(e as Error).message}`;
      wake.disabled = false;
    }
  });
  const toggle = h('label', { class: 'toggle' },
    h('input', { type: 'checkbox', ...(prefs.useNano ? { checked: true } : {}), onchange: (e: Event) => savePrefs({ useNano: (e.target as HTMLInputElement).checked }) }),
    ' Use Gemini Nano when available');

  // The page is drawn first; Chrome can take seconds to say whether its AI is ready.
  const aiSlot = h('div', {});
  const drawAi = (a: Availability) => {
    light.className = `light ${a === 'available' ? 'on' : 'off'}`;
    statusText.textContent = STATUS[a];
    if (a === 'downloadable' || a === 'downloading') aiSlot.replaceChildren(h('div', { class: 'wake' }, wake, bar));
    else aiSlot.replaceChildren(...(a === 'available' ? [toggle] : []));
  };
  const known = knownAvailability();
  if (known) drawAi(known);

  const solved = CASES.filter((c) => progress[c.id]?.solved).length;
  const total = totalScore(progress);

  // ---------- detective profile ----------
  let profile = loadProfile();
  const rank = rankFor(total);
  const meaning = (cn: string) => { const w = cn.split(' ')[0]; return MEANINGS[w] ? `${w}: ${MEANINGS[w]}` : ''; };
  const nameEl = h('strong', { class: 'codename', title: meaning(profile.codename) }, profile.codename);
  const reroll = h('button', { class: 'btn ghost small', type: 'button', title: 'Pick another codename' }, 'New codename');
  reroll.addEventListener('click', () => { profile = rerollCodename(); nameEl.textContent = profile.codename; nameEl.title = meaning(profile.codename); announce(`Your codename is now ${profile.codename}`); });
  const toNext = rank.next ? Math.min(100, Math.round((total / rank.next.at) * 100)) : 100;
  const liSlot = h('span', { class: 'li-slot' });
  const profileCard = h('section', { class: 'profile', 'aria-label': 'Your detective profile' },
    h('div', { class: 'badge-rank', 'aria-hidden': 'true' }, rankInitials(rank.title)),
    h('div', { class: 'profile-main' },
      h('p', { class: 'kicker' }, rank.title),
      nameEl,
      h('div', { class: 'progress rank-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': rank.next?.at ?? total, 'aria-valuenow': total, 'aria-label': 'Progress to next rank' }, h('div', { class: 'progress-fill', style: `width:${toNext}%` })),
      h('p', { class: 'muted small' }, `${total} points · best ${CASES.length * MAX_CASE_SCORE}`, rank.next ? ` · ${rank.next.at - total} to ${rank.next.title}` : ' · top rank'),
    ),
    h('div', { class: 'profile-actions' },
      profile.locked ? null : reroll,
      liSlot,
    ),
  );
  // Optional sign-in is loaded after the page is drawn.
  void import('../account').then((a) => a.getMe()).then((m) => {
    if (!m.enabled) return;
    if (!m.signedIn) liSlot.replaceChildren(h('a', { class: 'btn li-btn small', href: '#/account' }, 'Sign in with LinkedIn'));
    else {
      liSlot.replaceChildren(h('a', { class: 'btn ghost small', href: '#/account' }, m.display === 'name' ? (m.first ?? 'Account') : 'Account'));
      if (m.display === 'name' && m.name) nameEl.textContent = `${m.name} · ${profile.codename}`;
    }
  }).catch(() => undefined);
  const old = legacy(progress);
  const legacyNote = old.length ? h('p', { class: 'callout small' }, `${old.length === 1 ? 'One solve' : `${old.length} solves`} from before the leaderboard can't be posted, because the old version kept no case log for the server to check. Replay ${old.map((id) => CASES.find((c) => c.id === id)?.title).join(', ')} to put ${old.length === 1 ? 'it' : 'them'} on the board.`) : null;

  // ---------- continue hero + case of the week ----------
  const cow = caseOfWeek();
  const next = CASES.find((c) => !progress[c.id]?.solved);
  const waiting = unposted(progress).length;
  const returning = Object.keys(progress).length > 0;
  const cowTop = h('ol', { class: 'cow-top', 'aria-label': 'This week on the featured case' }, h('li', { class: 'muted small' }, 'Loading this week\u2019s top detectives…'));
  void fetchBoard('week', 3, profile.codename, cow.id).then((b) => {
    if (b.error) { cowTop.replaceChildren(h('li', { class: 'muted small' }, 'Weekly board not reachable right now.')); return; }
    cowTop.replaceChildren(...(b.rows.length ? b.rows.map((r) => h('li', { class: r.codename === profile.codename ? 'me' : '' }, h('span', {}, `#${r.rank} ${r.codename}`), h('span', { class: 'pts' }, `${r.score}${r.clean ? ' ✦' : ''}`))) : [h('li', { class: 'muted small' }, 'Nobody has solved it this week. Take the top spot.')]),
      ...(b.me && b.me.rank > 3 ? [h('li', { class: 'me' }, h('span', {}, `#${b.me.rank} you`), h('span', { class: 'pts' }, `${b.me.score}`))] : []));
  });
  const cowSolved = progress[cow.id]?.solved;
  const hero = h('section', { class: 'hero-grid' },
    h('article', { class: 'continue-card' },
      h('p', { class: 'kicker' }, returning ? 'Pick up where you left off' : 'Start here'),
      next ? h('h2', {}, next.title) : h('h2', {}, 'Every case solved'),
      next ? h('p', { class: 'muted' }, next.tagline) : h('p', { class: 'muted' }, 'Chase 110 on each case, or a clean streak.'),
      h('div', { class: 'actions' },
        next ? h('button', { class: 'btn', type: 'button', onclick: () => open(next.id) }, returning ? `Continue: Case ${String(next.number).padStart(2, '0')} →` : 'Open Case 01 →') : h('button', { class: 'btn', type: 'button', onclick: openProfile }, 'See your profile'),
      ),
      waiting ? h('p', { class: 'small post-wait' }, `${waiting} best score${waiting === 1 ? '' : 's'} waiting to post. Retrying now.`) : null,
    ),
    h('article', { class: 'cow-card' },
      h('p', { class: 'kicker' }, '★ Case of the week'),
      h('h2', {}, cow.title),
      h('p', { class: 'muted small' }, `${cow.tagline} Rotates every Monday (IST).`),
      cowTop,
      h('div', { class: 'actions' }, h('button', { class: cowSolved ? 'btn ghost small' : 'btn small', type: 'button', onclick: () => open(cow.id) }, cowSolved ? 'Beat your score' : 'Take the case'),
        h('button', { class: 'btn ghost small', type: 'button', onclick: openBoard }, 'Weekly board')),
    ),
  );

  root.replaceChildren(
    h('main', { class: 'home' },
      h('header', { class: 'home-head' },
        h('p', { class: 'kicker' }, 'A game for aspiring AI product managers'),
        h('h1', {}, 'Compliance ', h('em', {}, 'Jasoos')),
        h('p', { class: 'lede' }, 'AI features at Indian financial firms are breaking real rules. Question the witnesses, link the evidence, and name who is accountable, which rule they broke, and the proof.'),
        h('div', { class: `nano-status ${'LanguageModel' in globalThis ? 'ai-wait' : ''}` }, light, statusText),
        // The AI controls share this row, so their arrival does not push the page down or leave a gap if there are none.
        h('div', { class: `home-row ${'LanguageModel' in globalThis ? 'ai-wait' : ''}` },
          h('nav', { class: 'home-nav', 'aria-label': 'Your pages' },
            h('button', { class: 'btn ghost small', type: 'button', onclick: openBoard }, 'Leaderboard'),
            h('button', { class: 'btn ghost small', type: 'button', onclick: openProfile }, 'Profile'),
            h('button', { class: 'btn ghost small', type: 'button', onclick: openSettings }, 'Settings'),
          ),
          aiSlot,
        ),
      ),
      hero,
      legacyNote,
      h('section', { 'aria-labelledby': 'cases-h' },
        h('div', { class: 'row-between' }, h('h2', { id: 'cases-h' }, 'Case files'), h('p', { class: 'muted' }, `${solved} of ${CASES.length} solved · ${total} points`)),
        h('ol', { class: 'case-list' }, ...CASES.map((c) => {
          const p = progress[c.id];
          return h('li', {},
            h('button', { class: 'case-card', type: 'button', onclick: () => open(c.id) },
              h('span', { class: 'case-no' }, `Case ${String(c.number).padStart(2, '0')}`, c.id === cow.id ? h('span', { class: 'cow-tag' }, ' ★ this week') : null),
              h('span', { class: 'case-title' }, c.title),
              h('span', { class: 'case-tag' }, c.tagline),
              h('span', { class: `stamp-mini ${p ? (p.solved ? 'ok' : 'shut') : ''}` }, p ? (p.solved ? `Solved · ${p.score} pts` : 'Closed unsolved') : 'Open'),
            ));
        })),
        // The map shows the same cases as the folders, so it folds away; it starts closed on phones, where it can only scroll sideways.
        h('details', { class: 'map-details', ...(window.matchMedia('(min-width: 701px)').matches ? { open: true } : {}) },
          h('summary', {}, 'Cases on the city map'),
          h('div', { class: 'map-wrap' }, cityMap(CASES, progress, open, cow.id)),
        ),
      ),
      profileCard,
      h('footer', { class: 'home-foot' },
        h('p', {}, 'For learning, not legal advice. Firms and people are fictional; the rules are real, linked to their sources and checked on 28 Nov 2026.'),
        h('p', {}, 'Play runs in your browser and nothing you type leaves this device. Your best scores post to the leaderboard under your codename (switch off in Settings). Read aloud is optional; if you also switch on Google online voices, the game text being read goes to Google. ', h('a', { href: 'https://ainpm.in/', target: '_blank', rel: 'noopener' }, 'Made by Ian Pinto, ainpm.in')),
      ),
    ),
  );
  void offerReview(root, hero);
  void nanoAvailability(true).then((a) => { if (statusText.isConnected && a !== known) drawAi(a); });
}

// After the page is drawn: fetch the practice material and, only if something is due, add a card below the start cards.
async function offerReview(root: HTMLElement, hero: HTMLElement): Promise<void> {
  const { due } = reviewsNow(await loadPractice());
  if (!due.length || !hero.isConnected || !root.contains(hero)) return;
  const ui = await import('./guide').catch(() => null);
  if (!hero.isConnected) return;
  const guide = ui?.mountGuide('home', () => []) ?? null;
  hero.after(h('section', { class: 'review-card', 'aria-labelledby': 'review-due-h' },
    h('div', {}, h('h2', { id: 'review-due-h' }, 'Review due'),
      h('p', { class: 'muted small' }, `${due.length} question${due.length === 1 ? '' : 's'} on cases you finished, one at a time.`)),
    h('div', { class: 'actions' }, h('a', { class: 'btn', href: '#/review' }, 'Start a review'), guide?.opener() ?? null)),
    ...(guide ? [guide.panel] : []));
  guide?.moment('review');
}
