// GET /api/leaderboard?board=total|<caseId>&limit=50: top scores, codenames only.
import { cors, one, type Req, type Res } from '../lib/http.js';
import { pipeline } from '../lib/redis.js';
import { CASES } from '../lib/shared/cases.js';

export async function handle(req: Req, res: Res, fetchImpl: typeof fetch = fetch): Promise<void> {
  if (cors(req, res)) return;
  if (req.method !== 'GET') { res.status(405).json({ error: 'GET only' }); return; }
  const board = one(req.query?.board) || 'total';
  if (board !== 'total' && !CASES.some((c) => c.id === board)) { res.status(400).json({ error: 'unknown board' }); return; }
  const limit = Math.min(100, Math.max(1, Number(one(req.query?.limit)) || 50));
  try {
    const [flat] = await pipeline([['ZRANGE', `lb:${board}`, 0, limit - 1, 'REV', 'WITHSCORES']], fetchImpl);
    const arr = (flat as string[]) ?? [];
    const rows = [] as { codename: string; score: number; rank: number }[];
    for (let i = 0; i < arr.length; i += 2) rows.push({ codename: arr[i], score: Number(arr[i + 1]), rank: i / 2 + 1 });
    res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=60');
    res.status(200).json({ board, rows });
  } catch (e) {
    res.status(503).json({ error: (e as Error).message === 'storage not configured' ? 'the leaderboard is not set up yet' : 'the leaderboard is busy' });
  }
}

export default function handler(req: Req, res: Res): Promise<void> { return handle(req, res); }
