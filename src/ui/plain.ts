// A rule in one plain sentence, shown above the fuller summary and its source. No Listen button.
import type { Case } from '../engine/types';
import { RULES } from '../content';
import { plainLine } from '../learning/check';
import { practice } from '../learning/bundle';
import { h } from './dom';

export function plainRule(c: Case, ruleId: string): HTMLElement | null {
  const shown = plainLine(c, ruleId, RULES, practice().draftLines);
  return shown ? h('div', { class: 'in-short' },
    shown.draft ? h('span', { class: 'draft-tag' }, 'Draft, not approved') : null,
    h('p', { class: 'in-short-line' }, h('strong', {}, 'In short: '), shown.line),
    h('p', { class: 'in-short-note' }, 'Simplified. The fuller summary and source follow.')) : null;
}
