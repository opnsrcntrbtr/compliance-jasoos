// POST /api/score: replay a finished case with the game's own engine and, if the score checks out,
// record the best score per codename per case and the codename's total.
import { cors, clientIp, type Req, type Res } from '../lib/http.js';
import { pipeline } from '../lib/redis.js';
import { replay, MAX_STRIKES, type Attempt } from '../lib/shared/engine.js';
import { isCodename } from '../lib/shared/codename.js';
import { CASES } from '../lib/shared/cases.js';

const RATE_PER_MIN = 10;

function bad(res: Res, code: number, error: string): void { res.status(code).json({ ok: false, error }); }

export async function handle(req: Req, res: Res, fetchImpl: typeof fetch = fetch): Promise<void> {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return bad(res, 405, 'POST only');
  const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {}) as Record<string, unknown>;
  if (JSON.stringify(body).length > 8000) return bad(res, 413, 'payload too large');

  const { v, codename, caseId, score, found, attempts } = body;
  if (v !== 1) return bad(res, 400, 'unsupported version');
  if (!isCodename(codename)) return bad(res, 400, 'codenames must come from the game');
  const c = CASES.find((x) => x.id === caseId);
  if (!c) return bad(res, 400, 'unknown case');
  if (!Array.isArray(found) || !Array.isArray(attempts) || attempts.length < 1 || attempts.length > MAX_STRIKES) return bad(res, 400, 'bad case log');
  if (typeof score !== 'number') return bad(res, 400, 'missing score');

  const ip = clientIp(req);
  const minute = Math.floor(Date.now() / 60000);
  try {
    const [count] = await pipeline([['INCR', `rl:${ip}:${minute}`], ['EXPIRE', `rl:${ip}:${minute}`, 120]], fetchImpl);
    if (Number(count) > RATE_PER_MIN) return bad(res, 429, 'too many submissions; try again in a minute');

    const st = replay(c, (found as unknown[]).map(String).slice(0, 40), attempts as Attempt[]);
    if (!st.solved) return bad(res, 422, 'the case log does not solve this case');
    if (st.score !== score) return bad(res, 422, `the case log scores ${st.score}, not ${score}`);

    const name = codename;
    const [prev] = await pipeline([['HGET', `best:${name}`, c.id]], fetchImpl);
    const improved = prev === null || prev === undefined || st.score > Number(prev);
    const cmds: (string | number)[][] = [];
    if (improved) cmds.push(['HSET', `best:${name}`, c.id, st.score], ['ZADD', `lb:${c.id}`, 'GT', st.score, name]);
    cmds.push(['HVALS', `best:${name}`], ['ZREVRANK', `lb:${c.id}`, name]);
    const out = await pipeline(cmds, fetchImpl);
    const vals = out[out.length - 2] as string[];
    const rank = out[out.length - 1] as number | null;
    const total = (vals ?? []).reduce((a, x) => a + Number(x), 0);
    await pipeline([['ZADD', 'lb:total', total, name]], fetchImpl);
    res.status(200).json({ ok: true, score: st.score, improved, total, rank: rank === null ? undefined : rank + 1 });
  } catch (e) {
    bad(res, 503, (e as Error).message === 'storage not configured' ? 'the leaderboard is not set up yet' : 'the leaderboard is busy; try again');
  }
}

export default function handler(req: Req, res: Res): Promise<void> { return handle(req, res); }
