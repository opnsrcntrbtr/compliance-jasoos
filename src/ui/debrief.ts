import type { Case } from '../engine/types';
import type { CaseState } from '../engine/engine';
import { factById } from '../engine/engine';
import { ruleById } from '../content';
import { h, link } from './dom';

export function renderDebrief(root: HTMLElement, c: Case, state: CaseState, solved: boolean, note: string | undefined, onExit: () => void, onNext: (() => void) | null): void {
  const r = ruleById(c.solution.rule)!;
  const missed = c.facts.filter((f) => !state.found.includes(f.id));
  root.replaceChildren(
    h('main', { class: 'debrief' },
      h('div', { class: `stamp ${solved ? 'ok' : 'bad'}`, role: 'img', 'aria-label': solved ? 'Breach confirmed' : 'Case closed unsolved' }, solved ? 'BREACH CONFIRMED' : 'CLOSED UNSOLVED'),
      h('p', { class: 'case-no' }, `Case ${String(c.number).padStart(2, '0')} · ${c.title}`),
      h('h1', {}, solved ? `Solved: ${state.score} points` : 'Out of accusations'),
      note ? h('p', { class: 'callout' }, note) : null,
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
