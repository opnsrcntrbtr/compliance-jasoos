import { CASES } from '../content';
import { legacy, loadPrefs, loadProgress, loadProfile, rerollCodename, savePrefs, totalScore } from '../store';
import { rankFor } from '../engine/codename';
import { MAX_CASE_SCORE } from '../engine/engine';
import { cityMap } from './art';
import { downloadNano, nanoAvailability, type Availability } from '../ai/nano';
import { h, announce } from './dom';

const STATUS: Record<Availability, string> = {
  available: 'Gemini Nano is ready on this device. Witnesses answer in their own words.',
  downloadable: 'Gemini Nano can be downloaded once (about 4 GB). Until then witnesses use written answers.',
  downloading: 'Gemini Nano is downloading. Witnesses use written answers until it is ready.',
  unavailable: 'Gemini Nano is not available on this device. Every case still plays with written answers.',
  unsupported: 'This browser has no built-in AI. Every case still plays with written answers; use Chrome 148+ on desktop for live witnesses.',
};

export async function renderHome(root: HTMLElement, open: (caseId: string) => void, openBoard: () => void, openProfile: () => void, openSettings: () => void): Promise<void> {
  const progress = loadProgress();
  const prefs = loadPrefs();
  const avail = await nanoAvailability(true);

  const light = h('span', { class: `light ${avail === 'available' ? 'on' : 'off'}`, 'aria-hidden': 'true' });
  const statusText = h('span', {}, STATUS[avail]);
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

  const solved = CASES.filter((c) => progress[c.id]?.solved).length;
  const total = totalScore(progress);

  // ---------- detective profile ----------
  let profile = loadProfile();
  const rank = rankFor(total);
  const nameEl = h('strong', { class: 'codename' }, profile.codename);
  const reroll = h('button', { class: 'btn ghost small', type: 'button', title: 'Pick another codename' }, 'New codename');
  reroll.addEventListener('click', () => { profile = rerollCodename(); nameEl.textContent = profile.codename; announce(`Your codename is now ${profile.codename}`); });
  const toNext = rank.next ? Math.min(100, Math.round((total / rank.next.at) * 100)) : 100;
  const profileCard = h('section', { class: 'profile', 'aria-label': 'Your detective profile' },
    h('div', { class: 'badge-rank', 'aria-hidden': 'true' }, rank.title.split(' ').map((w) => w[0]).join('')),
    h('div', { class: 'profile-main' },
      h('p', { class: 'kicker' }, rank.title),
      nameEl,
      h('div', { class: 'progress rank-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': rank.next?.at ?? total, 'aria-valuenow': total, 'aria-label': 'Progress to next rank' }, h('div', { class: 'progress-fill', style: `width:${toNext}%` })),
      h('p', { class: 'muted small' }, `${total} points · best ${CASES.length * MAX_CASE_SCORE}`, rank.next ? ` · ${rank.next.at - total} to ${rank.next.title}` : ' · top rank'),
    ),
    h('div', { class: 'profile-actions' },
      h('button', { class: 'btn small', type: 'button', onclick: openBoard }, 'Leaderboard'),
      h('button', { class: 'btn ghost small', type: 'button', onclick: openProfile }, 'Profile'),
      h('button', { class: 'btn ghost small', type: 'button', onclick: openSettings, 'aria-label': 'Settings' }, 'Settings'),
      profile.locked ? null : reroll,
    ),
  );
  const old = legacy(progress);
  const legacyNote = old.length ? h('p', { class: 'callout small' }, `${old.length === 1 ? 'One solve' : `${old.length} solves`} from before the leaderboard can't be posted, because the old version kept no case log for the server to check. Replay ${old.map((id) => CASES.find((c) => c.id === id)?.title).join(', ')} to put ${old.length === 1 ? 'it' : 'them'} on the board.`) : null;

  root.replaceChildren(
    h('main', { class: 'home' },
      h('header', { class: 'home-head' },
        h('p', { class: 'kicker' }, 'A game for aspiring AI product managers'),
        h('h1', {}, 'Compliance ', h('em', {}, 'Detective')),
        h('p', { class: 'lede' }, 'AI features at Indian financial firms are breaking real rules. Question the witnesses, link the evidence, and name who is accountable, which rule they broke, and the proof.'),
        h('div', { class: 'nano-status' }, light, statusText),
        (avail === 'downloadable' || avail === 'downloading') ? h('div', { class: 'wake' }, wake, bar) : null,
        avail === 'available' ? toggle : null,
      ),
      profileCard,
      legacyNote,
      h('section', { 'aria-labelledby': 'cases-h' },
        h('div', { class: 'row-between' }, h('h2', { id: 'cases-h' }, 'Case files'), h('p', { class: 'muted' }, `${solved} of ${CASES.length} solved · ${total} points`)),
        h('div', { class: 'map-wrap' }, cityMap(CASES, progress, open)),
        h('ol', { class: 'case-list' }, ...CASES.map((c) => {
          const p = progress[c.id];
          return h('li', {},
            h('button', { class: 'case-card', type: 'button', onclick: () => open(c.id) },
              h('span', { class: 'case-no' }, `Case ${String(c.number).padStart(2, '0')}`),
              h('span', { class: 'case-title' }, c.title),
              h('span', { class: 'case-tag' }, c.tagline),
              h('span', { class: `stamp-mini ${p?.solved ? 'ok' : ''}` }, p ? (p.solved ? `Solved · ${p.score} pts` : 'Closed unsolved') : 'Open'),
            ));
        })),
      ),
      h('footer', { class: 'home-foot' },
        h('p', {}, 'For learning, not legal advice. Firms and people are fictional; the rules are real, linked to their sources and checked on 28 Nov 2026.'),
        h('p', {}, 'Play runs in your browser and nothing you type leaves this device. Your best scores post to the leaderboard under your codename (switch off in Settings). ', h('a', { href: 'https://ainpm.in/', target: '_blank', rel: 'noopener' }, 'Made by Ian Pinto, ainpm.in')),
      ),
    ),
  );
}
