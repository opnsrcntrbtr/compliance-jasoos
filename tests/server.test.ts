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

// In-memory stand-in for the Upstash REST pipeline, covering only the commands the API uses.
let kv: Map<string, unknown>;
const fakeFetch = (async (_url: string, init: { body: string }) => {
  const cmds = JSON.parse(init.body) as string[][];
  const out = cmds.map(([op, key, ...a]) => {
    if (op === 'INCR') { const n = Number(kv.get(key) ?? 0) + 1; kv.set(key, n); return { result: n }; }
    if (op === 'EXPIRE') return { result: 1 };
    if (op.startsWith('H')) {
      const h = (kv.get(key) as Map<string, string>) ?? new Map<string, string>();
      if (op === 'HGET') return { result: h.get(a[0]) ?? null };
      if (op === 'HSET') { h.set(a[0], a[1]); kv.set(key, h); return { result: 1 }; }
      if (op === 'HVALS') return { result: [...h.values()] };
      if (op === 'HGETALL') return { result: [...h.entries()].flat() };
    }
    if (op.startsWith('S')) {
      const st = (kv.get(key) as Set<string>) ?? new Set<string>();
      if (op === 'SADD') { a.forEach((m) => st.add(m)); kv.set(key, st); return { result: 1 }; }
      if (op === 'SMISMEMBER') return { result: a.map((m) => (st.has(m) ? 1 : 0)) };
      if (op === 'SCARD') return { result: st.size };
      if (op === 'SMEMBERS') return { result: [...st] };
    }
    const z = (kv.get(key) as Map<string, number>) ?? new Map<string, number>();
    const sorted = () => [...z.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
    if (op === 'ZADD') { const gt = a[0] === 'GT'; const [sc, m] = gt ? [a[1], a[2]] : [a[0], a[1]]; if (!gt || !z.has(m) || Number(sc) > z.get(m)!) z.set(m, Number(sc)); kv.set(key, z); return { result: 1 }; }
    if (op === 'ZREVRANK') { const i = sorted().findIndex(([m]) => m === a[0]); return { result: i < 0 ? null : i }; }
    if (op === 'ZSCORE') return { result: z.has(a[0]) ? String(z.get(a[0])) : null };
    if (op === 'ZCARD') return { result: z.size };
    if (op === 'ZRANGE') return { result: sorted().slice(Number(a[0]), Number(a[1]) + 1).flatMap(([m, s]) => [m, String(s)]) };
    return { error: `unsupported ${op}` };
  });
  return new Response(JSON.stringify(out), { status: 200 });
}) as unknown as typeof fetch;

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

beforeEach(() => { kv = new Map(); env.KV_REST_API_URL = 'https://fake.upstash.io'; env.KV_REST_API_TOKEN = 't'; });

describe('leaderboard API', () => {
  test('accepts a real log and ranks it', async () => {
    const r = await post({ v: 1, codename: 'Saffron Heron 42', ...playPerfect(0) });
    expect(r.code).toBe(200);
    expect(r.body).toMatchObject({ ok: true, score: 110, total: 110, rank: 1, totalRank: 1, weekTotal: 110, weekRank: 1, clean: true });
    expect(r.headers['Access-Control-Allow-Origin']).toBe('https://play.ainpm.in');
  });
  test('refuses an inflated score', async () => {
    const r = await post({ v: 1, codename: 'Saffron Heron 42', ...playPerfect(0), score: 999 });
    expect(r.code).toBe(422);
  });
  test('refuses free-text names', async () => {
    const r = await post({ v: 1, codename: 'DROP TABLE 42', ...playPerfect(0) });
    expect(r.code).toBe(400);
  });
  test('totals sum best scores across cases and the board lists them', async () => {
    await post({ v: 1, codename: 'Ember Owl 11', ...playPerfect(0) });
    await post({ v: 1, codename: 'Ember Owl 11', ...playPerfect(1) });
    await post({ v: 1, codename: 'Ember Owl 11', ...playPerfect(1) }); // resubmission does not double count
    await post({ v: 1, codename: 'Teal Lynx 70', ...playPerfect(2) }, '5.6.7.8');
    const res = mockRes();
    await board({ method: 'GET', headers: {}, query: { board: 'total' } }, res, fakeFetch);
    expect(res.body).toMatchObject({ rows: [{ codename: 'Ember Owl 11', score: 220, rank: 1, clean: 2 }, { codename: 'Teal Lynx 70', score: 110, rank: 2, clean: 1 }], count: 2 });
    const wk = mockRes();
    await board({ method: 'GET', headers: {}, query: { board: 'week' } }, wk, fakeFetch);
    expect(wk.body).toMatchObject({ rows: [{ codename: 'Ember Owl 11', score: 220 }, { codename: 'Teal Lynx 70', score: 110 }] });
  });
  test('rate limits bursts from one address', async () => {
    let last = 0;
    for (let i = 0; i < 12; i++) last = (await post({ v: 1, codename: 'Iron Fox 33', ...playPerfect(0) })).code;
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
    const ok = await post({ v: 1, codename: 'Cobalt Crane 21', caseId: c.id, score: 90, found: s.found, attempts: s.attempts, hints: 2 });
    expect(ok.body).toMatchObject({ ok: true, score: 90, clean: false });
    const lie = await post({ v: 1, codename: 'Cobalt Crane 21', caseId: c.id, score: 110, found: s.found, attempts: s.attempts, hints: 0 }, '9.9.9.9');
    expect(lie.code).toBe(200); // a hint-free claim with the same log is genuinely worth 110: hints are self-reported
  });
  test('shows my rank and neighbours when I am outside the top N', async () => {
    const names = ['Amber Heron 10', 'Amber Heron 11', 'Amber Heron 12', 'Amber Heron 13', 'Amber Heron 14'];
    for (const [i, n] of names.entries()) await post({ v: 1, codename: n, ...playPerfect(i) }, `10.0.0.${i}`);
    await post({ v: 1, codename: 'Amber Heron 11', ...playPerfect(5) }, '10.0.1.1');
    const res = mockRes();
    await board({ method: 'GET', headers: {}, query: { board: 'total', limit: '2', me: 'Amber Heron 14' } }, res, fakeFetch);
    const b = res.body as { rows: unknown[]; me: { rank: number }; around: { codename: string }[] };
    expect(b.rows).toHaveLength(2);
    expect(b.me.rank).toBe(5);
    expect(b.around.map((x) => x.codename)).toContain('Amber Heron 14');
  });
  test('player endpoint returns ranks and best scores', async () => {
    await post({ v: 1, codename: 'Quill Raven 55', ...playPerfect(0) });
    const res = mockRes();
    await player({ method: 'GET', headers: {}, query: { codename: 'Quill Raven 55' } }, res, fakeFetch);
    expect(res.body).toMatchObject({ total: { rank: 1, score: 110, of: 1 }, weekly: { rank: 1, score: 110 }, best: { [CASES[0].id]: 110 }, clean: [CASES[0].id] });
  });
  test('weeks roll over on Monday India time', () => {
    expect(isoWeekIST(new Date('2026-11-29T18:29:00Z'))).toBe('2026-W48'); // Sun 23:59 IST
    expect(isoWeekIST(new Date('2026-11-29T18:31:00Z'))).toBe('2026-W49'); // Mon 00:01 IST
  });
});

describe('case of the week', () => {
  test('weekly per-case board records this week only', async () => {
    kv = new Map(); env.KV_REST_API_URL = 'https://fake.upstash.io'; env.KV_REST_API_TOKEN = 't';
    await post({ v: 1, codename: 'Brass Owl 77', ...playPerfect(2) });
    const res = mockRes();
    await board({ method: 'GET', headers: {}, query: { board: 'week', case: CASES[2].id } }, res, fakeFetch);
    expect(res.body).toMatchObject({ rows: [{ codename: 'Brass Owl 77', score: 110, clean: 1 }] });
    const bad = mockRes();
    await board({ method: 'GET', headers: {}, query: { board: 'total', case: CASES[2].id } }, bad, fakeFetch);
    expect(bad.code).toBe(400);
  });
});
