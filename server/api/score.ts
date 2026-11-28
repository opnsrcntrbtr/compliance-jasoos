// POST /api/score: replay a finished case with the game's own engine and, if the score checks out,
// record best scores per codename (per case, all-time total, and this week's total).
import { cors, clientIp, type Req, type Res } from '../lib/http.js';
import { pipeline } from '../lib/redis.js';
import { isoWeekIST } from '../lib/week.js';
import { replay, isClean, MAX_STRIKES, type Attempt } from '../lib/shared/engine.js';
import { isCodename, migrateCodename } from '../lib/shared/codename.js';
import { ensureMigrated } from '../lib/migrate.js';
import { CASES } from '../lib/shared/cases.js';
import { currentUser } from '../lib/auth.js';

const RATE_PER_MIN = 10;
const sum = (xs: unknown) => ((xs as string[]) ?? []).reduce((a, x) => a + Number(x), 0);

function bad(res: Res, code: number, error: string): void { res.status(code).json({ ok: false, error }); }

export async function handle(req: Req, res: Res, fetchImpl: typeof fetch = fetch, now: Date = new Date()): Promise<void> {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return bad(res, 405, 'POST only');
  let body: Record<string, unknown>;
  try { body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {}) as Record<string, unknown>; } catch { return bad(res, 400, 'bad JSON'); }
  if (JSON.stringify(body).length > 8000) return bad(res, 413, 'payload too large');

  const { v, caseId, score, found, attempts, hints } = body;
  const codename = typeof body.codename === 'string' ? migrateCodename(body.codename) : body.codename;
  if (v !== 1) return bad(res, 400, 'unsupported version');
  if (!isCodename(codename)) return bad(res, 400, 'codenames must come from the game');
  const c = CASES.find((x) => x.id === caseId);
  if (!c) return bad(res, 400, 'unknown case');
  if (!Array.isArray(found) || !Array.isArray(attempts) || attempts.length < 1 || attempts.length > MAX_STRIKES) return bad(res, 400, 'bad case log');
  if (typeof score !== 'number') return bad(res, 400, 'missing score');

  const ip = clientIp(req);
  const minute = Math.floor(now.getTime() / 60000);
  try {
    await ensureMigrated(fetchImpl);
    const [count] = await pipeline([['INCR', `rl:${ip}:${minute}`], ['EXPIRE', `rl:${ip}:${minute}`, 120]], fetchImpl);
    if (Number(count) > RATE_PER_MIN) return bad(res, 429, 'too many submissions; try again in a minute');

    const st = replay(c, (found as unknown[]).map(String).slice(0, 40), attempts as Attempt[], Number(hints ?? 0));
    if (!st.solved) return bad(res, 422, 'the case log does not solve this case');
    if (st.score !== score) return bad(res, 422, `the case log scores ${st.score}, not ${score}`);

    const name = codename;
    // A codename linked to a LinkedIn account can only be posted to by that account.
    const sub = await currentUser(req, fetchImpl).catch(() => null);
    const [owner, userCode] = await pipeline([['GET', `alias:${name}`], sub ? ['HGET', `user:${sub}`, 'codename'] : ['GET', 'none']], fetchImpl);
    if (owner && owner !== sub) return bad(res, 409, 'that codename belongs to a signed-in detective; pick a new codename in Settings');
    if (sub && !owner && !userCode) await pipeline([['SET', `alias:${name}`, sub], ['HSET', `user:${sub}`, 'codename', name]], fetchImpl);
    const week = isoWeekIST(now);
    const wkHash = `bestw:${week}:${name}`;
    const [prev, prevWeek] = await pipeline([['HGET', `best:${name}`, c.id], ['HGET', wkHash, c.id]], fetchImpl);
    const improved = prev === null || prev === undefined || st.score > Number(prev);
    const improvedWeek = prevWeek === null || prevWeek === undefined || st.score > Number(prevWeek);
    const cmds: (string | number)[][] = [];
    if (improved) cmds.push(['HSET', `best:${name}`, c.id, st.score], ['ZADD', `lb:${c.id}`, 'GT', st.score, name]);
    if (improvedWeek) cmds.push(['HSET', wkHash, c.id, st.score], ['EXPIRE', wkHash, 20 * 86400], ['ZADD', `lb:week:${week}:${c.id}`, 'GT', st.score, name], ['EXPIRE', `lb:week:${week}:${c.id}`, 40 * 86400]);
    if (isClean(st)) cmds.push(['SADD', `clean:${c.id}`, name], ['SADD', `cleanby:${name}`, c.id]);
    cmds.push(['HVALS', `best:${name}`], ['HVALS', wkHash], ['ZREVRANK', `lb:${c.id}`, name]);
    const out = await pipeline(cmds, fetchImpl);
    const [vals, wvals, caseRank] = out.slice(-3);
    const total = sum(vals), weekTotal = sum(wvals);
    const ranks = await pipeline([
      ['ZADD', 'lb:total', total, name],
      ['ZADD', `lb:week:${week}`, weekTotal, name], ['EXPIRE', `lb:week:${week}`, 40 * 86400],
      ['ZREVRANK', 'lb:total', name], ['ZREVRANK', `lb:week:${week}`, name],
    ], fetchImpl);
    const rk = (x: unknown) => (x === null || x === undefined ? undefined : Number(x) + 1);
    res.status(200).json({ ok: true, score: st.score, improved, clean: isClean(st), total, weekTotal, week, rank: rk(caseRank), totalRank: rk(ranks[3]), weekRank: rk(ranks[4]) });
  } catch (e) {
    bad(res, 503, (e as Error).message === 'storage not configured' ? 'the leaderboard is not set up yet' : 'the leaderboard is busy; try again');
  }
}

export default function handler(req: Req, res: Res): Promise<void> { return handle(req, res); }
