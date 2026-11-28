import { describe, expect, test } from 'vitest';
import { CASES } from '../src/content';
import { accuse, discover, newState, replay, MAX_CASE_SCORE } from '../src/engine/engine';
import { isCodename, randomCodename, rankFor } from '../src/engine/codename';

describe('scoring', () => {
  test('perfect solve with exact proof earns the maximum', () => {
    for (const c of CASES) {
      const s = newState(c);
      discover(s, c.solution.proof);
      const v = accuse(c, s, c.solution.culprit, c.solution.rule, c.solution.proof);
      expect(v.kind, c.id).toBe('solved');
      expect(s.score, c.id).toBe(MAX_CASE_SCORE);
    }
  });
  test('an irrelevant pinned card loses the tight-proof bonus', () => {
    const c = CASES[0];
    const s = newState(c);
    discover(s, c.facts.map((f) => f.id));
    const extra = c.facts.find((f) => !c.solution.proof.includes(f.id))!.id;
    accuse(c, s, c.solution.culprit, c.solution.rule, [...c.solution.proof, extra]);
    expect(s.score).toBe(105);
  });
  test('each wrong accusation costs 25 and is logged', () => {
    const c = CASES[3];
    const s = newState(c);
    discover(s, c.solution.proof);
    accuse(c, s, 'attacker', c.solution.rule, c.solution.proof);
    accuse(c, s, c.solution.culprit, c.solution.rule, c.solution.proof);
    expect(s.attempts).toHaveLength(2);
    expect(s.score).toBe(MAX_CASE_SCORE - 25);
  });
});

describe('replay (leaderboard check)', () => {
  test('replaying a real log gives the same score', () => {
    const c = CASES[6];
    const s = newState(c);
    discover(s, c.solution.proof);
    accuse(c, s, 'glintrack', c.solution.rule, c.solution.proof);
    accuse(c, s, c.solution.culprit, c.solution.rule, c.solution.proof.slice(0, 2));
    const r = replay(c, s.found, s.attempts);
    expect(r.solved).toBe(true);
    expect(r.score).toBe(s.score);
  });
  test('made-up fact ids are ignored, so proof cannot be faked', () => {
    const c = CASES[1];
    const r = replay(c, ['not-a-fact'], [{ culprit: c.solution.culprit, rule: c.solution.rule, proof: ['not-a-fact'] }]);
    expect(r.solved).toBe(false);
  });
  test('only the first three attempts count', () => {
    const c = CASES[0];
    const wrong = { culprit: 'investor', rule: c.solution.rule, proof: c.solution.proof };
    const right = { culprit: c.solution.culprit, rule: c.solution.rule, proof: c.solution.proof };
    const r = replay(c, c.solution.proof, [wrong, wrong, wrong, right]);
    expect(r.solved).toBe(false);
    expect(r.score).toBe(0);
  });
});

describe('codenames and ranks', () => {
  test('generated codenames pass the server check', () => {
    for (let i = 0; i < 200; i++) expect(isCodename(randomCodename())).toBe(true);
  });
  test('free text is refused', () => {
    for (const bad of ['Ian Pinto', 'Saffron Heron 7', 'Saffron Heron 420', 'saffron heron 42', 'Saffron Unicorn 42', '<b>Saffron</b> Heron 42', 42])
      expect(isCodename(bad)).toBe(false);
  });
  test('rank titles rise with the total', () => {
    expect(rankFor(0).title).toBe('Rookie');
    expect(rankFor(260).title).toBe('Inspector');
    expect(rankFor(770).title).toBe('Chief Examiner');
    expect(rankFor(770).next).toBeUndefined();
  });
});
