import { beforeEach, describe, expect, test } from 'vitest';

const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;

const { recordFirstTry, loadFirstTries, skillSummary, exportFirstTries, deleteFirstTries, saveResult, resetProgress, exportProgress } = await import('../src/store');
const { CASES } = await import('../src/content');

const c = CASES[0];
const right = { culprit: c.solution.culprit, rule: c.solution.rule, proof: c.solution.proof.slice(0, 2), hints: 0 };
const wrong = { culprit: 'vendor', rule: 'certin-6-hours', proof: ['launch-memo'], hints: 1 };

beforeEach(() => mem.clear());

describe('first-try learning record', () => {
  test('freezes the first accusation with a timestamp; later plays are practice', () => {
    expect(recordFirstTry(c.id, wrong)).toBe(true);
    const first = loadFirstTries()[c.id];
    expect(first).toMatchObject(wrong);
    expect(Number.isNaN(Date.parse(first.at))).toBe(false);
    expect(recordFirstTry(c.id, right)).toBe(false);
    expect(loadFirstTries()[c.id]).toEqual(first);
  });
  test('a case finished before the record existed is never counted as a first try', () => {
    saveResult(c.id, { solved: true, score: 100, strikes: 0, hints: 0, mainRule: true, found: [], attempts: [] });
    expect(recordFirstTry(c.id, right)).toBe(false);
    expect(loadFirstTries()).toEqual({});
  });
  test('counts accountability, rule and evidence on first tries only', () => {
    recordFirstTry(c.id, wrong);
    const d = CASES[1];
    recordFirstTry(d.id, { culprit: d.solution.culprit, rule: d.solution.rule, proof: [d.solution.proof[0]], hints: 0 });
    expect(skillSummary(loadFirstTries(), CASES)).toEqual({ cases: 2, culpritRight: 1, ruleRight: 1, keyPinned: 1, keyTotal: c.solution.proof.length + d.solution.proof.length, extraPinned: 1, withHints: 1 });
  });
  test('ignores records for cases that no longer exist', () => {
    recordFirstTry('gone', right);
    expect(skillSummary(loadFirstTries(), CASES).cases).toBe(0);
  });
  test('exports and deletes; a deleted record cannot be refilled by replaying a finished case', () => {
    recordFirstTry(c.id, right);
    saveResult(c.id, { solved: true, score: 105, strikes: 0, hints: 0, mainRule: true, found: [], attempts: [] });
    expect(JSON.parse(exportFirstTries()).firstTries[c.id].rule).toBe(c.solution.rule);
    expect(JSON.parse(exportProgress()).firstTries[c.id]).toBeTruthy();
    deleteFirstTries();
    expect(loadFirstTries()).toEqual({});
    expect(recordFirstTry(c.id, right)).toBe(false);
  });
  test('resetting progress erases the record too', () => {
    recordFirstTry(c.id, right);
    resetProgress();
    expect(loadFirstTries()).toEqual({});
  });
});
