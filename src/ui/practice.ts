// Practice after a case. Answers come only from the approved pack; nothing here is scored or sent.
import type { Case } from '../engine/types';
import type { CasePack, PlainRule } from '../learning/types';
import { fixesResult, linkResult } from '../learning/check';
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

const NONE_LABEL = 'None of these';

/**
 * "For each: which part of the rule does this card show?" One card at a time, each explained at once.
 * `onChecked` is called once, after the last card, so leaving midway records nothing.
 */
export function linkStep(c: Case, pack: CasePack & { draft?: boolean }, rule: PlainRule, onChecked: (picks: Record<string, string>) => void, onDone: () => void): HTMLElement {
  const { parts, cards } = pack.link!;
  const picks: Record<string, string> = {};
  const body = h('div', {});
  const labelOf = (id: string) => parts.find((p) => p.id === id)?.label ?? NONE_LABEL;

  const draw = (i: number) => {
    const card = cards[i];
    const fact = c.facts.find((f) => f.id === card.factId)!;
    const check = h('button', { class: 'btn', type: 'submit', disabled: true }, 'Check');
    const radios = [...parts.map((p) => ({ id: p.id, label: p.label })), { id: 'none', label: `${NONE_LABEL}: it shows how it happened, or concerns another duty` }]
      .map((o) => ({ o, input: h('input', { type: 'radio', name: `link-${card.factId}`, value: o.id, onchange: () => { check.disabled = false; } }) }));
    const rows = radios.map(({ o, input }) => h('li', { class: 'choice-row', 'data-part': o.id }, h('label', {}, input, h('span', {}, o.label))));
    const actions = h('div', { class: 'actions' }, h('span', { class: 'muted small' }, `Card ${i + 1} of ${cards.length}`), check);
    const form = h('form', { onsubmit: ((e: Event) => {
      e.preventDefault();
      const chosen = radios.find((r) => r.input.checked)?.o.id;
      if (!chosen || !check.isConnected) return;
      picks[card.factId] = chosen;
      const r = linkResult([card], picks)[0];
      radios.forEach(({ input }) => { input.disabled = true; });
      rows.find((row) => row.dataset.part === card.answer)?.classList.add('works');
      if (!r.ok) rows.find((row) => row.dataset.part === chosen)?.classList.add('fails');
      const part = parts.find((p) => p.id === card.answer);
      const feedback = h('div', { class: 'practice-summary', tabindex: -1 },
        h('p', {}, r.ok ? 'That matches the file. ' : `The file’s answer: ${labelOf(card.answer)}. `, h('span', { class: 'choice-why-text' }, card.why)),
        part ? h('p', { class: 'rule-words' }, 'The rule’s own words: “', part.span, '”') : null);
      const last = i === cards.length - 1;
      if (last) onChecked({ ...picks });
      const next = h('button', { class: 'btn', type: 'button', onclick: () => { if (last) onDone(); else { draw(i + 1); (body.querySelector('input') as HTMLInputElement).focus(); } } }, last ? 'Continue' : 'Next card');
      actions.replaceChildren(h('span', { class: 'muted small' }, `Card ${i + 1} of ${cards.length}`), next);
      actions.before(feedback);
      feedback.focus();
      announce(feedback.textContent ?? '');
    }) as EventListener },
      h('article', { class: 'practice-card' }, h('h3', {}, fact.title), h('p', { class: 'evidence' }, fact.text)),
      h('fieldset', {}, h('legend', {}, 'For each: which part of the rule does this card show?'), h('ul', { class: 'choices' }, ...rows)),
      actions);
    body.replaceChildren(form);
  };
  draw(0);
  return h('div', { class: 'practice' },
    draftTag(Boolean(pack.draft)),
    h('h2', {}, 'Link the proof'),
    h('p', { class: 'practice-rule' }, h('strong', {}, 'The rule: '), rule.short),
    // Where a second rule earns partial credit, say which one this step uses.
    c.solution.altRules?.length ? h('p', { class: 'muted small' }, 'Linking uses the main rule.') : null,
    body);
}
