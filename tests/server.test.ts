import { beforeEach, describe, expect, test } from 'vitest';
import { handle as score } from '../server/api/score';
import { handle as board } from '../server/api/leaderboard';
import gEngine from '../src/engine/engine.ts?raw';
import gTypes from '../src/engine/types.ts?raw';
import gCode from '../src/engine/codename.ts?raw';
import sEngine from '../server/lib/shared/engine.ts?raw';
import sTypes from '../server/lib/shared/types.ts?raw';
import sCode from '../server/lib/shared/codename.ts?raw';
import { CASES } from '../src/content';
import { newState, discover, accuse } from '../src/engine/engine';

// In-memory stand-in for the Upstash REST pipeline, covering only the commands the API uses.
let kv: Map<string, unknown>;
const fakeFetch = (async (_url: string, init: { body: string }) => {
  const cmds = JSON.parse(init.body) as string[][];
  const out = cmds.map(([op, key, ...a]) => {
    if (op === 'INCR') { const n = Number(kv.get(key) ?? 0) + 1; kv.set(key, n); return { result: n }; }
    if (op === 'EXPIRE') return { result: 1 };
    const h = (kv.get(key) as Map<string, string>) ?? new Map<string, string>();
    if (op === 'HGET') return { result: h.get(a[0]) ?? null };
    if (op === 'HSET') { h.set(a[0], a[1]); kv.set(key, h); return { result: 1 }; }
    if (op === 'HVALS') return { result: [...h.values()] };
    const z = (kv.get(key) as Map<string, number>) ?? new Map<string, number>();
    const sorted = () => [...z.entries()].sort((x, y) => y[1] - x[1]);
    if (op === 'ZADD') { const gt = a[0] === 'GT'; const [sc, m] = gt ? [a[1], a[2]] : [a[0], a[1]]; if (!gt || !z.has(m) || Number(sc) > z.get(m)!) z.set(m, Number(sc)); kv.set(key, z); return { result: 1 }; }
    if (op === 'ZREVRANK') { const i = sorted().findIndex(([m]) => m === a[0]); return { result: i < 0 ? null : i }; }
    if (op === 'ZRANGE') return { result: sorted().slice(0, Number(a[1]) + 1).flatMap(([m, s]) => [m, String(s)]) };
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
    expect(r.body).toMatchObject({ ok: true, score: 110, total: 110, rank: 1 });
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
    expect(res.body).toMatchObject({ rows: [{ codename: 'Ember Owl 11', score: 220, rank: 1 }, { codename: 'Teal Lynx 70', score: 110, rank: 2 }] });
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
});
