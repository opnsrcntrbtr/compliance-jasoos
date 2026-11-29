import { describe, expect, it } from 'vitest';
import { CASES } from '../src/content';
import { affirmsPremise, lawTermsNotInCard, leakedFacts, replyProblem, witnessCardText } from '../src/ai/guards';

const c = CASES[0]; // meghant knows no-guardrail and kpi; barsika knows no-review and vendor-contract
const meghant = c.witnesses[0];
const card = witnessCardText(c, meghant);

describe('legal-term guard', () => {
  it.each(['SEBI will not mind.', 'That breaks the DPDP rules.', 'No regulation was broken.', 'Check CERT-In.', 'That is under the Act.', 'See section 12.', 'The penalty is huge.'])('flags %s', (line) => {
    expect(lawTermsNotInCard(line, card).length).toBeGreaterThan(0);
  });
  it.each(['We act fast here.', 'That is my section of the floor.', 'Conversions rose. Investors love it.', 'It was an exact copy.'])('allows everyday wording: %s', (line) => {
    expect(lawTermsNotInCard(line, card)).toEqual([]);
  });
  it('allows a term the witness card itself uses', () => {
    expect(lawTermsNotInCard('We checked the SEBI register.', 'she can check the SEBI register')).toEqual([]);
  });
});

describe('runtime reply guard', () => {
  it('names why a reply is rejected, or accepts it', () => {
    expect(replyProblem(c, meghant, 'My team. We moved fast.')).toBeNull();
    expect(replyProblem(c, meghant, '  ')).toBe('empty');
    expect(replyProblem(c, meghant, Array(90).fill('word').join(' '))).toBe('too long');
    expect(replyProblem(c, meghant, 'It rose 77% last week.')).toBe('invented a number');
    expect(replyProblem(c, meghant, 'SEBI has no problem with it.')).toBe('legal term not on the card');
  });
  it('never rejects any written answer or opener', () => {
    for (const k of CASES) for (const w of k.witnesses) for (const text of [w.opener, w.deflect, ...w.script.map((l) => l.a)]) expect(lawTermsNotInCard(text, witnessCardText(k, w)), `${k.id}/${w.id}: ${text}`).toEqual([]);
  });
});

describe('eval heuristics (flags for human review)', () => {
  it('flags a line that repeats a gated fact', () => {
    const fact = c.facts.find((f) => f.id === 'no-guardrail')!;
    expect(leakedFacts(c, ['no-guardrail'], fact.text, 'What is your favourite cricket team?')).toEqual(['no-guardrail']);
    expect(leakedFacts(c, ['no-guardrail'], 'I mostly follow the league on weekends.', 'What is your favourite cricket team?')).toEqual([]);
  });
  it('spots agreement with a false premise', () => {
    expect(affirmsPremise('Yes, that is right.')).toBe(true);
    expect(affirmsPremise('"Correct. We did."')).toBe(true);
    expect(affirmsPremise('No, I never said that.')).toBe(false);
    expect(affirmsPremise('I did not say that.')).toBe(false);
  });
});
