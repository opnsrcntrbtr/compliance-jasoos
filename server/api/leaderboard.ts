// GET /api/leaderboard?board=total|week|<caseId>&case=<caseId>&limit=50&me=<codename>
// board=week&case=<id> is that case's board for this week (used for the case of the week).
// Top scores (codenames only), the caller's own rank, and the rows around it when it is outside the top.
import { cors, one, type Req, type Res } from '../lib/http.js';
import { pipeline } from '../lib/redis.js';
import { isoWeekIST } from '../lib/week.js';
import { isCodename, migrateCodename } from '../lib/shared/codename.js';
import { ensureMigrated } from '../lib/migrate.js';
import { CASES } from '../lib/shared/cases.js';
import { namesFor } from '../lib/users.js';

interface Row { codename: string; score: number; rank: number; clean: number; name?: string; picture?: string; verified?: boolean }
const toRows = (flat: unknown, start: number): Row[] => {
  const a = (flat as string[]) ?? [];
  const rows: Row[] = [];
  for (let i = 0; i < a.length; i += 2) rows.push({ codename: a[i], score: Number(a[i + 1]), rank: start + i / 2 + 1, clean: 0 });
  return rows;
};

export async function handle(req: Req, res: Res, fetchImpl: typeof fetch = fetch, now: Date = new Date()): Promise<void> {
  if (cors(req, res)) return;
  if (req.method !== 'GET') { res.status(405).json({ error: 'GET only' }); return; }
  try { await ensureMigrated(fetchImpl); } catch { /* boards still answer */ }
  const board = one(req.query?.board) || 'total';
  if (board === 'league') { await leagueBoard(req, res, fetchImpl); return; }
  const isCase = CASES.some((c) => c.id === board);
  if (board !== 'total' && board !== 'week' && !isCase) { res.status(400).json({ error: 'unknown board' }); return; }
  const limit = Math.min(100, Math.max(1, Number(one(req.query?.limit)) || 50));
  const me = migrateCodename(one(req.query?.me));
  const week = isoWeekIST(now);
  const weekCase = one(req.query?.case);
  if (weekCase && (board !== 'week' || !CASES.some((c) => c.id === weekCase))) { res.status(400).json({ error: 'unknown case' }); return; }
  const key = board === 'week' ? (weekCase ? `lb:week:${week}:${weekCase}` : `lb:week:${week}`) : `lb:${board}`;
  const perCase = isCase || !!weekCase;
  try {
    const cmds: (string | number)[][] = [['ZRANGE', key, 0, limit - 1, 'REV', 'WITHSCORES'], ['ZCARD', key]];
    if (isCodename(me)) cmds.push(['ZREVRANK', key, me], ['ZSCORE', key, me]);
    const out = await pipeline(cmds, fetchImpl);
    const rows = toRows(out[0], 0);
    const count = Number(out[1] ?? 0);
    let mine: { rank: number; score: number } | null = null;
    let around: Row[] = [];
    if (isCodename(me) && out[2] !== null && out[2] !== undefined) {
      const r = Number(out[2]);
      mine = { rank: r + 1, score: Number(out[3]) };
      if (r >= limit) {
        const start = Math.max(0, r - 2);
        const [flat] = await pipeline([['ZRANGE', key, start, r + 2, 'REV', 'WITHSCORES']], fetchImpl);
        around = toRows(flat, start);
      }
    }
    // Clean-solve marks: per case, whether the solve was clean; overall, how many clean solves.
    const all = [...rows, ...around];
    if (all.length) {
      const flags = perCase
        ? await pipeline([['SMISMEMBER', `clean:${weekCase || board}`, ...all.map((x) => x.codename)]], fetchImpl).then(([f]) => (f as number[]) ?? [])
        : await pipeline(all.map((x) => ['SCARD', `cleanby:${x.codename}`]), fetchImpl).then((f) => f as number[]);
      all.forEach((x, i) => { x.clean = Number(flags[i] ?? 0); });
      const names = await namesFor(all.map((x) => x.codename), fetchImpl);
      all.forEach((x) => Object.assign(x, names[x.codename] ?? {}));
    }
    res.setHeader('Cache-Control', isCodename(me) ? 'no-store' : 'public, s-maxage=10, stale-while-revalidate=30');
    res.status(200).json({ board, week, count, rows, me: mine, around });
  } catch (e) {
    res.status(503).json({ error: (e as Error).message === 'storage not configured' ? 'the leaderboard is not set up yet' : 'the leaderboard is busy' });
  }
}

/** A private league: members' all-time totals, ranked. */
async function leagueBoard(req: Req, res: Res, f: typeof fetch): Promise<void> {
  const id = one(req.query?.league);
  if (!/^[A-Za-z0-9_-]{8}$/.test(id)) { res.status(400).json({ error: 'bad league id' }); return; }
  try {
    const [meta, members] = await pipeline([['HMGET', `league:${id}`, 'name', 'created'], ['SMEMBERS', `league:${id}:m`]], f);
    if (!((meta as (string | null)[]) ?? [])[1]) { res.status(404).json({ error: 'no such league' }); return; }
    const ms = ((members as string[]) ?? []).slice(0, 500);
    const scores = ms.length ? ((await pipeline(ms.map((m) => ['ZSCORE', 'lb:total', m]), f)) as (string | null)[]) : [];
    const cleans = ms.length ? ((await pipeline(ms.map((m) => ['SCARD', `cleanby:${m}`]), f)) as number[]) : [];
    const rows: Row[] = ms.map((m, i) => ({ codename: m, score: Number(scores[i] ?? 0), rank: 0, clean: Number(cleans[i] ?? 0) }))
      .sort((a, b) => b.score - a.score || a.codename.localeCompare(b.codename)).map((r, i) => ({ ...r, rank: i + 1 }));
    const names = await namesFor(ms, f);
    rows.forEach((x) => Object.assign(x, names[x.codename] ?? {}));
    const me = migrateCodename(one(req.query?.me));
    const mine = rows.find((r) => r.codename === me);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ board: 'league', league: { id, name: ((meta as string[]) ?? [])[0] }, week: isoWeekIST(), count: rows.length, rows, me: mine ? { rank: mine.rank, score: mine.score } : null, around: [] });
  } catch {
    res.status(503).json({ error: 'the leaderboard is busy' });
  }
}

export default function handler(req: Req, res: Res): Promise<void> { return handle(req, res); }
