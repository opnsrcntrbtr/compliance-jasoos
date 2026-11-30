// One review question at a time, at most three a visit. Answers come from approved material; nothing is scored or sent.
import { CASES, ruleById } from '../content';
import { loadPractice } from '../learning/bundle';
import { usablePack } from '../learning/check';
import { reviewsNow } from '../learning/due';
import { recordStep } from '../learning/record';
import { reviewQuestion, VISIT_LIMIT, type Due } from '../learning/schedule';
import type { Scenario } from '../learning/types';
import { h, link, announce } from './dom';
import { mountGuide } from './guide';
import { plainRule } from './plain';
import { draftTag, focusStep } from './practice';

export async function renderReview(root: HTMLElement, onExit: () => void): Promise<void> {
  const bundle = await loadPractice();
  let answered = 0;
  const guide = mountGuide('review', () => []);
  const body = h('div', {});

  const nothing = (heading: string, line: string) => {
    body.replaceChildren(h('div', { class: 'practice' }, h('h2', {}, heading), h('p', {}, line),
      h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: onExit }, 'Done'))));
  };

  const ask = (item: Due) => {
    const c = CASES.find((x) => x.id === item.caseId)!;
    const pack = usablePack(c, bundle)!;
    const question = reviewQuestion(pack, item.step);
    const scenario = item.step === 1 ? (question as Scenario) : null;
    const rule = ruleById(c.solution.rule)!;
    const check = h('button', { class: 'btn', type: 'submit', disabled: true }, 'Check');
    const radios = question.options.map((_o, i) => h('input', { type: 'radio', name: 'review', value: String(i), onchange: () => { check.disabled = false; } }));
    const rows = question.options.map((o, i) => h('li', { class: 'choice-row' }, h('label', {}, radios[i], h('span', {}, o.text))));
    const actions = h('div', { class: 'actions' }, check);

    const form = h('form', { class: 'practice', onsubmit: ((e: Event) => {
      e.preventDefault();
      const i = radios.findIndex((r) => r.checked);
      if (i < 0 || !check.isConnected) return;
      recordStep(c.id, question.id, i, new Date());
      answered += 1;
      radios.forEach((r) => { r.disabled = true; });
      const right = question.options.findIndex((o) => o.right);
      rows[right].classList.add('works');
      if (i !== right) rows[i].classList.add('fails');
      const chosen = question.options[i];
      const feedback = h('div', { class: 'practice-summary', tabindex: -1 },
        h('p', {}, chosen.right ? 'That matches the file. ' : 'Not this one. ', h('span', { class: 'choice-why-text' }, chosen.why)),
        chosen.right ? null : h('p', {}, `The file’s answer: ${question.options[right].text}. `, h('span', { class: 'choice-why-text' }, question.options[right].why)),
        scenario ? h('p', {}, 'What it shares with the case: ', h('span', { class: 'choice-why-text' }, scenario.same)) : null);
      const source = h('section', { class: 'rule-card' },
        h('p', { class: 'kicker' }, 'The rule'),
        h('h3', {}, rule.title),
        rule.notice ? h('p', { class: 'rule-notice' }, rule.notice) : null,
        plainRule(c, rule.id),
        h('p', {}, rule.summary),
        h('p', { class: 'muted small' }, `${rule.inForce} · checked ${rule.checkedOn}`),
        h('p', {}, link(rule.url, 'Read the source'), rule.secondary ? ' · ' : '', rule.secondary ? link(rule.secondary.url, rule.secondary.label) : ''));
      const more = answered < VISIT_LIMIT && reviewsNow(bundle).due.length > 0;
      actions.replaceChildren(
        ...(more ? [h('button', { class: 'btn', type: 'button', onclick: () => { next(); focusStep(body); } }, 'Another')] : []),
        h('button', { class: more ? 'btn ghost' : 'btn', type: 'button', onclick: onExit }, 'Done'));
      actions.before(feedback, source);
      feedback.focus();
      announce(feedback.textContent ?? '');
    }) as EventListener },
      draftTag(pack.draft),
      h('p', { class: 'kicker' }, `Case ${String(c.number).padStart(2, '0')} · ${c.title}`),
      h('h2', {}, scenario ? 'A new situation' : 'From a case you finished'),
      // The new situation sits beside the case it is compared with.
      scenario ? h('div', { class: 'compare' },
        h('article', { class: 'practice-card' }, h('h3', {}, 'New'), h('p', {}, scenario.story)),
        h('article', { class: 'practice-card' }, h('h3', {}, 'The case you finished'), h('p', {}, c.tagline), h('p', {}, c.debrief.lesson))) : null,
      h('fieldset', {}, h('legend', {}, question.q), h('ul', { class: 'choices' }, ...rows)),
      h('p', { class: 'muted small' }, 'Not scored. Your answer is saved on this device only.'),
      actions);
    body.replaceChildren(form);
  };

  const next = () => {
    const { due, next: later } = reviewsNow(bundle);
    if (due.length && answered < VISIT_LIMIT) { ask(due[0]); return; }
    nothing('Nothing is due', later
      ? `The next question is due on ${later.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}.`
      : 'Questions come due after you finish a case that has them.');
  };

  next();
  root.replaceChildren(h('main', { class: 'debrief review-page' },
    h('div', { class: 'review-top' }, guide?.opener() ?? null, h('button', { class: 'btn ghost', type: 'button', onclick: onExit }, '← Case files')),
    guide?.panel ?? null,
    h('p', { class: 'kicker' }, 'Review'),
    h('h1', {}, 'One question at a time'),
    body));
}
