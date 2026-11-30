import { describe, expect, it } from 'vitest';
import { dueItems, nextDue, reviewQuestion, VISIT_LIMIT } from '../src/learning/schedule';
import type { LearningRecord } from '../src/learning/record';

// Local dates only (never "Z" strings): the rules are about calendar days where the player is.
const at = (month: number, day: number, h = 10, min = 0) => new Date(2026, month - 1, day, h, min);
const iso = (d: Date) => d.toISOString();
const record = (cases: Record<string, Date[]> = {}): LearningRecord => ({ v: 1, cases: Object.fromEntries(Object.entries(cases).map(([id, steps]) => [id, { finishedAt: iso(at(12, 1)), steps: steps.map((d, i) => ({ at: iso(d), questionId: `q${i}`, choice: 0 })) }])) });
const all = new Set(['a', 'b']);
const due = (r: LearningRecord, finished: Record<string, string>, now: Date, available = all) => dueItems(r, finished, available, now).map((x) => `${x.caseId}:${x.step}`);

describe('review schedule', () => {
  const late = { a: iso(at(12, 1, 23, 50)) };
  it('is not due on the day the case is finished, and is due the next calendar day', () => {
    expect(due(record(), late, at(12, 1, 23, 59))).toEqual([]);
    expect(due(record(), late, at(12, 2, 0, 10))).toEqual(['a:0']);
  });
  it('counts each later step from when the one before was done', () => {
    const one = record({ a: [at(12, 10)] });
    expect(due(one, late, at(12, 15, 23, 59))).toEqual([]);
    expect(due(one, late, at(12, 16, 0, 1))).toEqual(['a:1']);
    const two = record({ a: [at(12, 10), at(12, 20)] });
    expect(due(two, late, new Date(2027, 0, 2, 23, 59))).toEqual([]);
    expect(due(two, late, new Date(2027, 0, 3, 0, 1))).toEqual(['a:2']);
  });
  it('ends after three steps, and late steps never pile up', () => {
    expect(due(record({ a: [at(12, 2), at(12, 8), at(12, 22)] }), late, new Date(2027, 5, 1))).toEqual([]);
    expect(due(record(), late, new Date(2027, 0, 15))).toEqual(['a:0']);
  });
  it('keeps a case without material waiting, and makes it due as soon as it ships', () => {
    expect(due(record(), late, at(12, 20), new Set())).toEqual([]);
    expect(due(record(), late, at(12, 20))).toEqual(['a:0']);
  });
  it.each<[string, Record<string, string>, LearningRecord, Date]>([
    ['a finish date in the future', { a: iso(at(12, 30)) }, record(), at(12, 5)],
    ['an unreadable date', { a: 'not a date' }, record(), at(12, 5)],
    ['a clock moved back before the last answer', { a: iso(at(12, 1)) }, record({ a: [at(12, 20)] }), at(12, 10)],
  ])('shows nothing, without throwing, for %s', (_n, finished, r, now) => {
    expect(due(r, finished, now)).toEqual([]);
  });
  it('lists the longest-waiting first, one per case', () => {
    expect(due(record(), { a: iso(at(12, 5)), b: iso(at(12, 2)) }, at(12, 20))).toEqual(['b:0', 'a:0']);
  });
  it('says when the next one is due', () => {
    expect(nextDue(record(), { a: iso(at(12, 5, 18)), b: iso(at(12, 9)) }, all, at(12, 5, 19))).toEqual(at(12, 6, 0, 0));
    expect(nextDue(record(), {}, all, at(12, 5))).toBeNull();
    expect(nextDue(record(), { a: iso(at(12, 1)) }, all, at(12, 5))).toBeNull(); // already due, nothing later
  });
  it('allows three questions a visit', () => {
    expect(VISIT_LIMIT).toBe(3);
  });
});

describe('which question a step asks', () => {
  const q = (id: string) => ({ id, q: id, options: [] });
  const pack = { recall: [q('first'), q('second')], scenario: { ...q('new'), story: 's', same: 'x' } } as never;
  it('asks recall, then the new situation, then recall again', () => {
    expect([0, 1, 2].map((s) => reviewQuestion(pack, s as 0 | 1 | 2).id)).toEqual(['first', 'new', 'second']);
  });
});
