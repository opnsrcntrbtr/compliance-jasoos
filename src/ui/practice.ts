// Practice after a case. Answers come only from the approved pack; nothing here is scored or sent.
import type { CasePack } from '../learning/types';
import { fixesResult } from '../learning/check';
import { h, announce } from './dom';

export const draftTag = (draft: boolean): HTMLElement | null => (draft ? h('span', { class: 'draft-tag' }, 'Draft, not approved') : null);

/** A step's heading takes focus when the step appears. */
export function focusStep(step: HTMLElement): void {
  const head = step.querySelector<HTMLElement>('h2');
  if (head) { head.tabIndex = -1; head.focus(); }
}

/** "Pick the two that fix the cause." Each option is then explained in words. */
export function fixesStep(pack: CasePack & { draft?: boolean }, onChecked: (picked: string[]) => void, onDone: () => void): HTMLElement {
  const check = h('button', { class: 'btn', type: 'submit', disabled: true }, 'Check');
  const count = h('span', { class: 'muted small', role: 'status' }, '0 of 2 chosen');
  const boxes = pack.fixes.map((f) => h('input', { type: 'checkbox', value: f.id }));
  const picked = () => boxes.filter((b) => b.checked).map((b) => b.value);
  const rows = pack.fixes.map((f, i) => h('li', { class: 'choice-row' }, h('label', {}, boxes[i], h('span', {}, f.text))));
  boxes.forEach((b) => b.addEventListener('change', () => { check.disabled = picked().length !== 2; count.textContent = `${picked().length} of 2 chosen`; }));

  const actions = h('div', { class: 'actions' }, count, check);
  const form = h('form', { class: 'practice', onsubmit: ((e: Event) => {
    e.preventDefault();
    const chosen = picked();
    if (chosen.length !== 2 || !check.isConnected) return;
    const results = fixesResult(pack.fixes, chosen);
    results.forEach((r, i) => {
      boxes[i].disabled = true;
      rows[i].classList.add(r.fixes ? 'works' : 'fails');
      rows[i].append(h('p', { class: 'choice-why' }, h('strong', {}, `${r.fixes ? 'Fixes the cause' : 'Leaves the cause in place'}${r.picked ? ' (you picked this)' : ''}. `), r.why));
    });
    onChecked(chosen);
    const right = results.filter((r) => r.picked && r.fixes).length;
    const summary = h('p', { class: 'practice-summary', tabindex: -1 }, `You picked ${right} of the 2 that fix the cause.`);
    const next = h('button', { class: 'btn', type: 'button', onclick: onDone }, 'Continue');
    actions.replaceChildren(next);
    actions.before(summary);
    summary.focus();
    announce(summary.textContent ?? '');
  }) as EventListener },
    draftTag(Boolean(pack.draft)),
    h('h2', {}, 'Choose the fixes'),
    h('p', { id: 'fixes-ask' }, 'Pick the two that fix the cause.'),
    h('ul', { class: 'choices', 'aria-describedby': 'fixes-ask' }, ...rows),
    actions);
  return form;
}
