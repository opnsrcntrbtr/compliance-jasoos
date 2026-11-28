// /api/leagues : private leagues, shared by invite link (LinkedIn's Connections API is partner-only).
//   GET  ?id=<id>                      -> league name, owner first name, member count, whether you are in it
//   POST {action:'create'}             -> new league named after you; you join it
//   POST {action:'join'|'leave', id}   -> join or leave (signed in, codename linked)
import { body, cors, one, sameSiteWrite, type Req, type Res } from '../lib/http.js';
import { pipeline } from '../lib/redis.js';
import { currentUser, randomToken } from '../lib/auth.js';
import { getUser } from '../lib/users.js';

const MAX_OWNED = 10, MAX_MEMBERS = 500;
const ID = /^[A-Za-z0-9_-]{8}$/;

export async function handle(req: Req, res: Res, f: typeof fetch = fetch): Promise<void> {
  if (cors(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  try {
    const sub = await currentUser(req, f);
    if (req.method === 'GET') {
      const id = one(req.query?.id);
      if (!ID.test(id)) { res.status(400).json({ error: 'bad league id' }); return; }
      const [meta, count] = await pipeline([['HMGET', `league:${id}`, 'name', 'ownerFirst', 'created'], ['SCARD', `league:${id}:m`]], f);
      const [name, ownerFirst, created] = (meta as (string | null)[]) ?? [];
      if (!created) { res.status(404).json({ error: 'no such league' }); return; }
      const joined = sub ? Number((await pipeline([['SISMEMBER', `myleagues:${sub}`, id]], f))[0]) === 1 : false;
      res.status(200).json({ id, name, ownerFirst, members: Number(count ?? 0), joined });
      return;
    }
    if (req.method !== 'POST' || !sameSiteWrite(req)) { res.status(405).json({ error: 'POST from the game only' }); return; }
    if (!sub) { res.status(401).json({ error: 'sign in with LinkedIn to use leagues' }); return; }
    const u = await getUser(sub, f);
    if (!u?.codename) { res.status(409).json({ error: 'link your codename first (solve a case while signed in)' }); return; }
    const b = body(req);
    if (b.action === 'create') {
      const [owned] = await pipeline([['SCARD', `owned:${sub}`]], f);
      if (Number(owned) >= MAX_OWNED) { res.status(429).json({ error: `you can run up to ${MAX_OWNED} leagues` }); return; }
      const id = randomToken(6).slice(0, 8);
      const name = `${u.first || 'A detective'}'s Adda`; // adda: a hangout where friends gather
      await pipeline([
        ['HSET', `league:${id}`, 'name', name, 'owner', sub, 'ownerFirst', u.first || '', 'created', new Date().toISOString()],
        ['SADD', `league:${id}:m`, u.codename], ['SADD', `myleagues:${sub}`, id], ['SADD', `owned:${sub}`, id],
      ], f);
      res.status(200).json({ ok: true, id, name });
      return;
    }
    const id = String(b.id ?? '');
    if (!ID.test(id)) { res.status(400).json({ error: 'bad league id' }); return; }
    const [created, count] = await pipeline([['HGET', `league:${id}`, 'created'], ['SCARD', `league:${id}:m`]], f);
    if (!created) { res.status(404).json({ error: 'no such league' }); return; }
    if (b.action === 'join') {
      if (Number(count) >= MAX_MEMBERS) { res.status(429).json({ error: 'this league is full' }); return; }
      await pipeline([['SADD', `league:${id}:m`, u.codename], ['SADD', `myleagues:${sub}`, id]], f);
      res.status(200).json({ ok: true });
      return;
    }
    if (b.action === 'leave') {
      await pipeline([['SREM', `league:${id}:m`, u.codename], ['SREM', `myleagues:${sub}`, id]], f);
      res.status(200).json({ ok: true });
      return;
    }
    res.status(400).json({ error: 'unknown action' });
  } catch {
    res.status(503).json({ error: 'leagues are busy; try again' });
  }
}

export default function handler(req: Req, res: Res): Promise<void> { return handle(req, res); }
