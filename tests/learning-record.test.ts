import { beforeEach, describe, expect, it, vi } from 'vitest';

const mem = new Map<string, string>();
let blocked = false;
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => { if (blocked) throw new Error('blocked'); return mem.get(k) ?? null; },
  setItem: (k: string, v: string) => { if (blocked) throw new Error('blocked'); mem.set(k, v); },
  removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;

const { deleteLearning, finishedDates, loadLearning, markFinished, recordFixes, recordLink, recordStep } = await import('../src/learning/record');
const { exportFirstTries, deleteFirstTries, exportProgress, resetProgress } = await import('../src/store');
const { submitScore } = await import('../src/leaderboard');

const at = (d: number) => new Date(2026, 11, d, 10, 0);
const KEY = 'cd-learning-v1';
beforeEach(() => { mem.clear(); blocked = false; });

describe('practice record', () => {
  it.each(['{', '[]', 'null', '{"v":0,"cases":{}}', '{"v":1,"cases":[]}', '{"v":1}', '"text"'])('treats %s as empty', (raw) => {
    mem.set(KEY, raw);
    expect(loadLearning()).toEqual({ v: 1, cases: {} });
  });
  it('drops damaged case entries and repairs a missing steps list', () => {
    mem.set(KEY, JSON.stringify({ v: 1, cases: { a: null, b: { finishedAt: 3 }, c: { finishedAt: at(1).toISOString(), steps: 'x' } } }));
    expect(loadLearning().cases).toEqual({ c: { finishedAt: at(1).toISOString(), steps: [] } });
  });
  it('keeps the first finish date', () => {
    markFinished('a', at(1)); markFinished('a', at(9));
    expect(loadLearning().cases.a.finishedAt).toBe(at(1).toISOString());
  });
  it('records only the first try at linking and fixes', () => {
    markFinished('a', at(1));
    expect(recordLink('a', { f: 'p' }, at(1))).toBe(true);
    expect(recordLink('a', { f: 'q' }, at(2))).toBe(false);
    expect(recordFixes('a', ['x', 'y'], at(1))).toBe(true);
    expect(recordFixes('a', ['z'], at(2))).toBe(false);
    expect(loadLearning().cases.a.link?.picks).toEqual({ f: 'p' });
    expect(loadLearning().cases.a.fixes?.picks).toEqual(['x', 'y']);
  });
  it('starts a record if a step arrives first', () => {
    recordStep('a', 'q1', 0, at(3));
    expect(loadLearning().cases.a.steps).toEqual([{ at: at(3).toISOString(), questionId: 'q1', choice: 0 }]);
    expect(loadLearning().cases.a.finishedAt).toBe(at(3).toISOString());
  });
  it('does not throw when storage is blocked', () => {
    blocked = true;
    expect(() => { markFinished('a', at(1)); recordStep('a', 'q', 1, at(1)); }).not.toThrow();
    expect(loadLearning()).toEqual({ v: 1, cases: {} });
  });
});

describe('when a case was finished', () => {
  const runs = [{ caseId: 'b', at: at(5).toISOString(), solved: true, clean: true, score: 100 }, { caseId: 'b', at: at(2).toISOString(), solved: false, clean: false, score: 0 }];
  it('uses the record, else the earliest run, else the saved result', () => {
    markFinished('a', at(1));
    const progress = { b: { solved: true, score: 100, strikes: 0, at: at(5).toISOString() }, c: { solved: true, score: 90, strikes: 1, at: at(7).toISOString() } };
    expect(finishedDates(runs, progress as never)).toEqual({ a: at(1).toISOString(), b: at(2).toISOString(), c: at(7).toISOString() });
  });
});

describe('export, reset and delete cover the practice record', () => {
  const fill = () => { markFinished('a', at(1)); recordLink('a', { f: 'p' }, at(1)); };
  it('exports it with the data download and the learning record', () => {
    fill();
    expect(JSON.parse(exportProgress()).practice.cases.a.link.picks).toEqual({ f: 'p' });
    expect(JSON.parse(exportFirstTries()).practice.cases.a).toBeTruthy();
  });
  it.each<[string, () => void]>([['reset', () => resetProgress()], ['delete learning record', () => deleteFirstTries()], ['delete practice', () => deleteLearning()]])('%s clears it', (_n, clear) => {
    fill(); clear();
    expect(loadLearning()).toEqual({ v: 1, cases: {} });
  });
});

describe('nothing new leaves the device', () => {
  it('posts exactly the same fields with a score as before', async () => {
    const send = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({ ok: true }), { status: 200 }));
    vi.stubGlobal('fetch', send);
    markFinished('a', at(1)); recordLink('a', { f: 'p' }, at(1)); recordStep('a', 'q', 0, at(2));
    await submitScore('Code Name 1', 'a', 100, ['f'], [{ culprit: 'x', rule: 'y', proof: ['f'] }], 0);
    expect(Object.keys(JSON.parse(String(send.mock.calls[0][1].body))).sort()).toEqual(['attempts', 'caseId', 'codename', 'found', 'hints', 'score', 'v']);
    vi.unstubAllGlobals();
  });
});
