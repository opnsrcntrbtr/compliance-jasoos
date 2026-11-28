import type { Case } from '../engine/types';
import type { CaseState } from '../engine/engine';
import { factById } from '../engine/engine';
import { ruleById } from '../content';
import { h, link, announce } from './dom';
import { loadProfile, loadProgress, markSubmitted, saveProfile, totalScore } from '../store';
import { submitScore } from '../leaderboard';
import { rankFor } from '../engine/codename';

export function renderDebrief(root: HTMLElement, c: Case, state: CaseState, solved: boolean, note: string | undefined, onExit: () => void, onNext: (() => void) | null, best = false, onBoard?: () => void): void {
  const r = ruleById(c.solution.rule)!;
  const missed = c.facts.filter((f) => !state.found.includes(f.id));
  const total = totalScore();
  const rank = rankFor(total);

  // ---------- leaderboard submission (opt-in) ----------
  const status = h('p', { class: 'small', role: 'status' });
  const saved = loadProgress()[c.id];
  const profile = loadProfile();
  const submit = h('button', { class: 'btn', type: 'button' }, `Submit ${saved?.score ?? state.score} as ${profile.codename}`);
  const alreadyIn = saved?.submitted !== undefined && saved.submitted >= (saved?.score ?? 0);
  submit.addEventListener('click', async () => {
    if (!saved?.attempts) return;
    submit.disabled = true; status.textContent = 'Sending your case log to be replayed…';
    const r = await submitScore(profile.codename, c.id, saved.score, saved.found ?? [], saved.attempts);
    if (r.ok) {
      markSubmitted(c.id, saved.score);
      if (!profile.locked) saveProfile({ ...profile, locked: true });
      status.textContent = `Verified and on the board${r.rank ? `: #${r.rank} for this case` : ''}${r.total !== undefined ? `, ${r.total} points overall` : ''}.`;
      status.className = 'small ok';
    } else {
      status.textContent = `Not submitted: ${r.error ?? 'unknown error'}. Your score is still saved on this device.`;
      status.className = 'small bad'; submit.disabled = false;
    }
    announce(status.textContent);
  });
  const scoreBox = solved ? h('section', { class: 'score-box' },
    h('div', {},
      h('p', { class: 'kicker' }, best ? 'New personal best' : 'Case score'),
      h('p', { class: 'big' }, `${state.score}`),
      h('p', { class: 'muted small' }, `${rank.title} · ${total} points overall${rank.next ? ` · ${rank.next.at - total} to ${rank.next.title}` : ''}`)),
    h('div', { class: 'submit' },
      alreadyIn ? h('p', { class: 'small ok' }, 'Your best score for this case is already on the board.') : saved?.attempts ? submit : h('p', { class: 'muted small' }, 'Your best for this case came from an older version, so it has no replay log. Solve it again to submit.'),
      status,
      onBoard ? h('button', { class: 'btn ghost small', type: 'button', onclick: onBoard }, 'View leaderboard') : null),
  ) : null;
  root.replaceChildren(
    h('main', { class: 'debrief' },
      h('div', { class: `stamp ${solved ? 'ok' : 'bad'}`, role: 'img', 'aria-label': solved ? 'Breach confirmed' : 'Case closed unsolved' }, solved ? 'BREACH CONFIRMED' : 'CLOSED UNSOLVED'),
      h('p', { class: 'case-no' }, `Case ${String(c.number).padStart(2, '0')} · ${c.title}`),
      h('h1', {}, solved ? `Solved: ${state.score} points` : 'Out of accusations'),
      note ? h('p', { class: 'callout' }, note) : null,
      scoreBox,
      h('p', { class: 'lede' }, c.debrief.summary),
      h('section', { class: 'rule-card' },
        h('p', { class: 'kicker' }, 'The real rule'),
        h('h2', {}, r.title),
        h('p', {}, r.summary),
        h('p', { class: 'muted small' }, `${r.inForce} · checked ${r.checkedOn}`),
        h('p', {}, link(r.url, 'Read the source'), r.secondary ? ' · ' : '', r.secondary ? link(r.secondary.url, r.secondary.label) : ''),
      ),
      h('div', { class: 'two' },
        h('section', {}, h('h2', {}, 'What went wrong'), h('p', {}, c.debrief.wrong)),
        h('section', {}, h('h2', {}, 'What the team should have built'), h('ul', {}, ...c.debrief.fixes.map((f) => h('li', {}, f)))),
      ),
      h('p', { class: 'lesson' }, c.debrief.lesson),
      h('p', { class: 'muted small' }, `You asked ${state.asked} question${state.asked === 1 ? '' : 's'} and found ${state.found.length} of ${c.facts.length} pieces of evidence.${missed.length ? ` Missed: ${missed.map((f) => factById(c, f.id)!.title).join(', ')}.` : ''}`),
      h('div', { class: 'actions' },
        h('button', { class: 'btn ghost', type: 'button', onclick: onExit }, 'Case files'),
        onNext ? h('button', { class: 'btn', type: 'button', onclick: onNext }, 'Next case →') : null,
      ),
      h('p', { class: 'muted small' }, 'For learning, not legal advice. Want to go deeper? ', link('https://ainpm.in/learn/', 'Free AI PM learning path'), ' · ', link('https://ainpm.in/articles/india-ai-regulation-for-product-managers/', 'India AI regulation for PMs')),
    ),
  );
  root.querySelector('h1')?.setAttribute('tabindex', '-1');
  (root.querySelector('h1') as HTMLElement | null)?.focus();
}
