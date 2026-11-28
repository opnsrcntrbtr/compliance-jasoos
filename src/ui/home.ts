import { CASES } from '../content';
import { loadPrefs, loadProgress, savePrefs } from '../store';
import { downloadNano, nanoAvailability, type Availability } from '../ai/nano';
import { h, announce } from './dom';

const STATUS: Record<Availability, string> = {
  available: 'Gemini Nano is ready on this device. Witnesses answer in their own words.',
  downloadable: 'Gemini Nano can be downloaded once (about 4 GB). Until then witnesses use written answers.',
  downloading: 'Gemini Nano is downloading. Witnesses use written answers until it is ready.',
  unavailable: 'Gemini Nano is not available on this device. Every case still plays with written answers.',
  unsupported: 'This browser has no built-in AI. Every case still plays with written answers; use Chrome 148+ on desktop for live witnesses.',
};

export async function renderHome(root: HTMLElement, open: (caseId: string) => void): Promise<void> {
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
  const total = CASES.reduce((a, c) => a + (progress[c.id]?.score ?? 0), 0);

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
      h('section', { 'aria-labelledby': 'cases-h' },
        h('div', { class: 'row-between' }, h('h2', { id: 'cases-h' }, 'Case files'), h('p', { class: 'muted' }, `${solved} of ${CASES.length} solved · ${total} points`)),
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
        h('p', {}, 'Runs entirely in your browser. Nothing you type leaves this device. ', h('a', { href: 'https://ainpm.in/', target: '_blank', rel: 'noopener' }, 'Made by Ian Pinto, ainpm.in')),
      ),
    ),
  );
}
