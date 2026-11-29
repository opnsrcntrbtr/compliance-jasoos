import { describe, expect, it } from 'vitest';
import { CASES, ruleById } from '../src/content';
import { wrongWhy } from '../src/engine/feedback';

const wrongRules = (c: (typeof CASES)[number]) => c.rules.filter((r) => r !== c.solution.rule && !(c.solution.altRules ?? []).includes(r));

describe('choice-specific feedback', () => {
  it.each(CASES.map((c) => [c.id, c] as const))('%s has feedback for every wrong suspect and rule', (_id, c) => {
    for (const s of c.suspects.filter((x) => x.id !== c.solution.culprit)) expect(wrongWhy(c, 'culprit', s.id, ''), s.id).toBeTruthy();
    for (const r of wrongRules(c)) expect(wrongWhy(c, 'rule', '', r), r).toBeTruthy();
  });

  it.each(CASES.map((c) => [c.id, c] as const))('%s feedback never names the answer', (_id, c) => {
    const culprit = c.suspects.find((s) => s.id === c.solution.culprit)!;
    // The first word of the culprit's name is the coined firm name that would give it away.
    const banned = [culprit.name.split(' ')[0], ...[c.solution.rule, ...(c.solution.altRules ?? [])].flatMap((id) => [ruleById(id)!.short, ruleById(id)!.title])].map((x) => x.toLowerCase());
    const texts = [...c.suspects.map((s) => s.why), ...Object.values(c.ruleWhy ?? {})].filter((x): x is string => Boolean(x));
    for (const text of texts) {
      for (const word of banned) expect(text.toLowerCase()).not.toContain(word);
      expect(text.length).toBeLessThanOrEqual(260);
    }
  });

  it('gives none for a proof failure or an unknown choice', () => {
    expect(wrongWhy(CASES[0], 'proof', 'vendor', 'certin-6-hours')).toBeUndefined();
    expect(wrongWhy(CASES[0], 'culprit', 'nope', '')).toBeUndefined();
  });
});
