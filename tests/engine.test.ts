import { describe, expect, test } from 'vitest';
import { accuse, allowedNumbers, factsForTurn, inventsNumbers, matchesTriggers, newState, scriptedAnswer, discover } from '../src/engine/engine';
import { CASES } from '../src/content';

const c1 = CASES[0];
const meghant = c1.witnesses.find((w) => w.id === 'meghant')!;

describe('triggers', () => {
  test('whole-word match, not substring', () => {
    const f = c1.facts.find((x) => x.id === 'kpi')!;
    expect(matchesTriggers('How are you measured, what is your target?', f)).toBe(true);
    expect(matchesTriggers('Tell me about targeting ads', f)).toBe(false);
  });
});

describe('fact gating', () => {
  test('model proposals need a matching question', () => {
    expect(factsForTurn(c1, meghant, 'Did you switch off any filter?', ['no-guardrail'])).toEqual(['no-guardrail']);
    expect(factsForTurn(c1, meghant, 'Nice weather today', ['no-guardrail'])).toEqual([]);
  });
  test('model cannot reveal facts the witness does not know', () => {
    expect(factsForTurn(c1, meghant, 'What does the vendor contract say?', ['vendor-contract'])).toEqual([]);
  });
  test('chips unlock their facts directly', () => {
    expect(factsForTurn(c1, meghant, 'x', [], ['kpi'])).toEqual(['kpi']);
  });
});

describe('scripted answers', () => {
  test('free text finds the closest scripted question', () => {
    const r = scriptedAnswer(c1, meghant, 'were the safety filters turned off?');
    expect(r.reveals).toContain('no-guardrail');
  });
  test('off-topic gets the deflection', () => {
    expect(scriptedAnswer(c1, meghant, 'what is your favourite film').a).toBe(meghant.deflect);
  });
});

describe('number guard', () => {
  test('flags numbers not in the witness card', () => {
    const allowed = allowedNumbers(c1, meghant);
    expect(inventsNumbers('Conversions rose 31% last month.', allowed)).toBe(false);
    expect(inventsNumbers('Conversions rose 45% last month.', allowed)).toBe(true);
  });
});

describe('accusation', () => {
  test('every case is solvable with its intended answer', () => {
    for (const c of CASES) {
      const s = newState(c);
      discover(s, c.solution.proof);
      const v = accuse(c, s, c.solution.culprit, c.solution.rule, c.solution.proof.slice(0, c.solution.minProof));
      expect(v.kind, c.id).toBe('solved');
    }
  });
  test('wrong culprit costs a strike; three strikes close the case', () => {
    const s = newState(c1);
    discover(s, c1.solution.proof);
    expect(accuse(c1, s, 'vendor', c1.solution.rule, c1.solution.proof).kind).toBe('wrong');
    expect(accuse(c1, s, 'model', c1.solution.rule, c1.solution.proof).kind).toBe('wrong');
    const v = accuse(c1, s, 'investor', c1.solution.rule, c1.solution.proof);
    expect(v.kind).toBe('out');
    expect(s.finished).toBe(true);
  });
  test('proof must be evidence actually found', () => {
    const s = newState(c1);
    const v = accuse(c1, s, 'fund', 'sebi-ai-responsibility', ['no-guardrail', 'vendor-contract']);
    expect(v).toMatchObject({ kind: 'wrong', reason: 'proof' });
  });
  test('an alternative rule solves with a smaller score', () => {
    const c3 = CASES[2];
    const s = newState(c3);
    discover(s, c3.solution.proof);
    const v = accuse(c3, s, 'nbfc', 'rbi-dl-grievance', c3.solution.proof);
    expect(v.kind).toBe('solved');
    if (v.kind === 'solved') expect(v.score).toBe(100); // 100 - 10 (secondary rule) + 10 (tight and full proof)
  });
});
