import { beforeEach, describe, expect, test } from 'vitest';

// Minimal localStorage for the store (vitest runs in Node).
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;

const { saveResult, loadProgress, unposted, legacy, markSubmitted } = await import('../src/store');
const { hintText } = await import('../src/engine/hints');
const { CASES } = await import('../src/content');
const { earnedBadges, bestStreak } = await import('../src/engine/badges');
const { loadRuns } = await import('../src/store');

const run = (score: number, extra: Partial<Parameters<typeof saveResult>[1]> = {}) => ({ solved: true, score, strikes: 0, hints: 0, mainRule: true, found: ['a'], attempts: [{ culprit: 'x', rule: 'y', proof: ['a'] }], ...extra });

beforeEach(() => mem.clear());

describe('saving results (the bug behind the missing high score)', () => {
  test('an equal score replaces a pre-v0.2 result that has no replay log', () => {
    mem.set('cd-progress-v1', JSON.stringify({ c1: { solved: true, score: 100, strikes: 0, at: '2026-11-28T11:26:40Z' } }));
    expect(legacy()).toEqual(['c1']);
    expect(saveResult('c1', run(100)).best).toBe(true);
    expect(loadProgress().c1.attempts).toHaveLength(1);
    expect(unposted()).toEqual(['c1']);
    expect(legacy()).toEqual([]);
  });
  test('a lower score never replaces the best, and posted bests leave the queue', () => {
    saveResult('c2', run(110));
    expect(saveResult('c2', run(85)).best).toBe(false);
    expect(loadProgress().c2.score).toBe(110);
    markSubmitted('c2', 110);
    expect(unposted()).toEqual([]);
  });
  test('clean solves feed badges and streaks', () => {
    saveResult('a', run(110)); saveResult('b', run(110)); saveResult('c', run(105));
    expect(bestStreak(loadRuns())).toBe(3);
    const b = earnedBadges(loadProgress(), loadRuns(), 7);
    expect([...b]).toEqual(expect.arrayContaining(['first-solve', 'clean-hands', 'full-house', 'rule-scholar', 'streak-3']));
    saveResult('d', run(75, { strikes: 1 }));
    expect(bestStreak(loadRuns())).toBe(3);
  });
});

describe('hints', () => {
  test('hint 1 names a missing key card and who knows it; hint 2 strikes out wrong rules', () => {
    const c = CASES[6];
    const h1 = hintText(c, 1, [...c.exhibits]);
    expect(h1).toMatch(/Missing evidence/);
    const h2 = hintText(c, 2, []);
    expect(h2).not.toContain('retail algo strategies');
    expect(h2).toContain('CERT-In');
  });
});

const { loadPrefs, savePrefs } = await import('../src/store');

describe('guide settings', () => {
  test('the guide is on by default and has seen nothing', () => {
    expect(loadPrefs().guide).toBe(true);
    expect(loadPrefs().guideSeen).toEqual([]);
  });
  test('only a saved false mutes the guide', () => {
    mem.set('cd-prefs-v1', JSON.stringify({ guide: 'no' }));
    expect(loadPrefs().guide).toBe(true);
    savePrefs({ guide: false });
    expect(loadPrefs().guide).toBe(false);
  });
  test('a damaged seen list loads as empty and keeps only text', () => {
    mem.set('cd-prefs-v1', JSON.stringify({ guideSeen: 'welcome' }));
    expect(loadPrefs().guideSeen).toEqual([]);
    mem.set('cd-prefs-v1', JSON.stringify({ guideSeen: ['wrong', 4] }));
    expect(loadPrefs().guideSeen).toEqual(['wrong']);
  });
});
