import { beforeEach, describe, expect, test } from 'vitest';
import { handle as score } from '../server/api/score';
import { handle as board } from '../server/api/leaderboard';
import { handle as player } from '../server/api/player';
import { isoWeekIST } from '../server/lib/week';
import gEngine from '../src/engine/engine.ts?raw';
import gTypes from '../src/engine/types.ts?raw';
import gCode from '../src/engine/codename.ts?raw';
import sEngine from '../server/lib/shared/engine.ts?raw';
import sTypes from '../server/lib/shared/types.ts?raw';
import sCode from '../server/lib/shared/codename.ts?raw';
import { CASES } from '../src/content';
import { newState, discover, accuse, takeHint } from '../src/engine/engine';

import { kv as store, resetKv, redisReply } from './fake-redis';
let kv: Map<string, unknown> = store;
const fakeFetch = (async (_url: string, init: { body: string }) => new Response(JSON.stringify(redisReply(JSON.parse(init.body))), { status: 200 })) as unknown as typeof fetch;
void kv;

function mockRes() {
  const r = { code: 0, body: undefined as unknown, headers: {} as Record<string, string>,
    status(c: number) { r.code = c; return r; }, setHeader(k: string, v: string) { r.headers[k] = v; return r; }, json(b: unknown) { r.body = b; }, end() {} };
  return r;
}
const env = (globalThis as unknown as { process: { env: Record<string, string> } }).process.env;

function playPerfect(i: number) {
  const c = CASES[i]; const s = newState(c); discover(s, c.solution.proof);
  accuse(c, s, c.solution.culprit, c.solution.rule, c.solution.proof);
  return { caseId: c.id, score: s.score, found: s.found, attempts: s.attempts };
}
const post = async (body: unknown, ip = '1.2.3.4') => { const res = mockRes(); await score({ method: 'POST', headers: { origin: 'https://play.ainpm.in', 'x-forwarded-for': ip }, body }, res, fakeFetch); return res; };

beforeEach(() => { resetKv(); kv = store; env.KV_REST_API_URL = 'https://fake.upstash.io'; env.KV_REST_API_TOKEN = 't'; });

describe('leaderboard API', () => {
  test('accepts a real log and ranks it', async () => {
    const r = await post({ v: 1, codename: 'Palash Heron 42', ...playPerfect(0) });
    expect(r.code).toBe(200);
    expect(r.body).toMatchObject({ ok: true, score: 110, total: 110, rank: 1, totalRank: 1, weekTotal: 110, weekRank: 1, clean: true });
    expect(r.headers['Access-Control-Allow-Origin']).toBe('https://play.ainpm.in');
  });
  test('refuses an inflated score', async () => {
    const r = await post({ v: 1, codename: 'Palash Heron 42', ...playPerfect(0), score: 999 });
    expect(r.code).toBe(422);
  });
  test('refuses free-text names', async () => {
    const r = await post({ v: 1, codename: 'DROP TABLE 42', ...playPerfect(0) });
    expect(r.code).toBe(400);
  });
  test('totals sum best scores across cases and the board lists them', async () => {
    await post({ v: 1, codename: 'Gulmohar Owl 11', ...playPerfect(0) });
    await post({ v: 1, codename: 'Gulmohar Owl 11', ...playPerfect(1) });
    await post({ v: 1, codename: 'Gulmohar Owl 11', ...playPerfect(1) }); // resubmission does not double count
    await post({ v: 1, codename: 'Jheel Lynx 70', ...playPerfect(2) }, '5.6.7.8');
    const res = mockRes();
    await board({ method: 'GET', headers: {}, query: { board: 'total' } }, res, fakeFetch);
    expect(res.body).toMatchObject({ rows: [{ codename: 'Gulmohar Owl 11', score: 220, rank: 1, clean: 2 }, { codename: 'Jheel Lynx 70', score: 110, rank: 2, clean: 1 }], count: 2 });
    const wk = mockRes();
    await board({ method: 'GET', headers: {}, query: { board: 'week' } }, wk, fakeFetch);
    expect(wk.body).toMatchObject({ rows: [{ codename: 'Gulmohar Owl 11', score: 220 }, { codename: 'Jheel Lynx 70', score: 110 }] });
  });
  test('rate limits bursts from one address', async () => {
    let last = 0;
    for (let i = 0; i < 12; i++) last = (await post({ v: 1, codename: 'Jasoos Fox 33', ...playPerfect(0) })).code;
    expect(last).toBe(429);
  });
  test('server copy of the engine is in sync with the game', () => {
    expect(sEngine).toContain(gEngine);
    expect(sTypes).toContain(gTypes);
    expect(sCode).toContain(gCode);
  });
  test('hints cost 10 each, replay agrees, and a hinted solve is not clean', async () => {
    const c = CASES[4]; const s = newState(c); discover(s, c.solution.proof); takeHint(s); takeHint(s);
    accuse(c, s, c.solution.culprit, c.solution.rule, c.solution.proof);
    expect(s.score).toBe(90);
    const ok = await post({ v: 1, codename: 'Chowk Crane 21', caseId: c.id, score: 90, found: s.found, attempts: s.attempts, hints: 2 });
    expect(ok.body).toMatchObject({ ok: true, score: 90, clean: false });
    const lie = await post({ v: 1, codename: 'Chowk Crane 21', caseId: c.id, score: 110, found: s.found, attempts: s.attempts, hints: 0 }, '9.9.9.9');
    expect(lie.code).toBe(200); // a hint-free claim with the same log is genuinely worth 110: hints are self-reported
  });
  test('shows my rank and neighbours when I am outside the top N', async () => {
    const names = ['Imli Heron 10', 'Imli Heron 11', 'Imli Heron 12', 'Imli Heron 13', 'Imli Heron 14'];
    for (const [i, n] of names.entries()) await post({ v: 1, codename: n, ...playPerfect(i) }, `10.0.0.${i}`);
    await post({ v: 1, codename: 'Imli Heron 11', ...playPerfect(5) }, '10.0.1.1');
    const res = mockRes();
    await board({ method: 'GET', headers: {}, query: { board: 'total', limit: '2', me: 'Imli Heron 14' } }, res, fakeFetch);
    const b = res.body as { rows: unknown[]; me: { rank: number }; around: { codename: string }[] };
    expect(b.rows).toHaveLength(2);
    expect(b.me.rank).toBe(5);
    expect(b.around.map((x) => x.codename)).toContain('Imli Heron 14');
  });
  test('player endpoint returns ranks and best scores', async () => {
    await post({ v: 1, codename: 'Suraag Drongo 55', ...playPerfect(0) });
    const res = mockRes();
    await player({ method: 'GET', headers: {}, query: { codename: 'Suraag Drongo 55' } }, res, fakeFetch);
    expect(res.body).toMatchObject({ total: { rank: 1, score: 110, of: 1 }, weekly: { rank: 1, score: 110 }, best: { [CASES[0].id]: 110 }, clean: [CASES[0].id] });
  });
  test('weeks roll over on Monday India time', () => {
    expect(isoWeekIST(new Date('2026-11-29T18:29:00Z'))).toBe('2026-W48'); // Sun 23:59 IST
    expect(isoWeekIST(new Date('2026-11-29T18:31:00Z'))).toBe('2026-W49'); // Mon 00:01 IST
  });
});

describe('case of the week', () => {
  test('weekly per-case board records this week only', async () => {
    resetKv(); env.KV_REST_API_URL = 'https://fake.upstash.io'; env.KV_REST_API_TOKEN = 't';
    await post({ v: 1, codename: 'Bunder Owl 77', ...playPerfect(2) });
    const res = mockRes();
    await board({ method: 'GET', headers: {}, query: { board: 'week', case: CASES[2].id } }, res, fakeFetch);
    expect(res.body).toMatchObject({ rows: [{ codename: 'Bunder Owl 77', score: 110, clean: 1 }] });
    const bad = mockRes();
    await board({ method: 'GET', headers: {}, query: { board: 'total', case: CASES[2].id } }, bad, fakeFetch);
    expect(bad.code).toBe(400);
  });
});
