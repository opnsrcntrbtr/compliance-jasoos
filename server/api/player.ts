// GET /api/player?codename=<codename>: one detective's ranks and best scores, for the profile page.
import { cors, one, type Req, type Res } from '../lib/http.js';
import { pipeline } from '../lib/redis.js';
import { isoWeekIST } from '../lib/week.js';
import { isCodename, migrateCodename } from '../lib/shared/codename.js';
import { CASES } from '../lib/shared/cases.js';

export async function handle(req: Req, res: Res, fetchImpl: typeof fetch = fetch, now: Date = new Date()): Promise<void> {
  if (cors(req, res)) return;
  if (req.method !== 'GET') { res.status(405).json({ error: 'GET only' }); return; }
  const name = migrateCodename(one(req.query?.codename));
  if (!isCodename(name)) { res.status(400).json({ error: 'codenames must come from the game' }); return; }
  const week = isoWeekIST(now);
  try {
    const out = await pipeline([
      ['ZREVRANK', 'lb:total', name], ['ZSCORE', 'lb:total', name], ['ZCARD', 'lb:total'],
      ['ZREVRANK', `lb:week:${week}`, name], ['ZSCORE', `lb:week:${week}`, name], ['ZCARD', `lb:week:${week}`],
      ['HGETALL', `best:${name}`], ['SMEMBERS', `cleanby:${name}`],
      ...CASES.map((c) => ['ZREVRANK', `lb:${c.id}`, name]),
    ], fetchImpl);
    const rk = (x: unknown) => (x === null || x === undefined ? null : Number(x) + 1);
    const flat = (out[6] as string[]) ?? [];
    const best: Record<string, number> = {};
    for (let i = 0; i < flat.length; i += 2) best[flat[i]] = Number(flat[i + 1]);
    const caseRanks: Record<string, number | null> = {};
    CASES.forEach((c, i) => { caseRanks[c.id] = rk(out[8 + i]); });
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      codename: name, week,
      total: { rank: rk(out[0]), score: out[1] === null ? 0 : Number(out[1]), of: Number(out[2] ?? 0) },
      weekly: { rank: rk(out[3]), score: out[4] === null ? 0 : Number(out[4]), of: Number(out[5] ?? 0) },
      best, clean: (out[7] as string[]) ?? [], caseRanks,
    });
  } catch (e) {
    res.status(503).json({ error: (e as Error).message === 'storage not configured' ? 'the leaderboard is not set up yet' : 'the leaderboard is busy' });
  }
}

export default function handler(req: Req, res: Res): Promise<void> { return handle(req, res); }
