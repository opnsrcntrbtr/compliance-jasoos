// /api/me : the signed-in player's account.
//   GET    -> account, leagues, whether posting is allowed
//   POST   {display: 'name'|'codename', codename} -> choose how you appear; link your codename
//   DELETE -> erase the account (name, photo, tokens, league memberships); scores stay under the codename
import { body, cors, sameSiteWrite, type Req, type Res } from '../lib/http.js';
import { pipeline } from '../lib/redis.js';
import { currentUser, endSession, linkedInConfig } from '../lib/auth.js';
import { getUser } from '../lib/users.js';
import { isCodename, migrateCodename } from '../lib/shared/codename.js';

export async function handle(req: Req, res: Res, f: typeof fetch = fetch): Promise<void> {
  if (cors(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  const enabled = !!linkedInConfig();
  try {
    const sub = enabled ? await currentUser(req, f) : null;
    if (req.method === 'GET') {
      if (!sub) { res.status(200).json({ enabled, signedIn: false }); return; }
      const u = await getUser(sub, f);
      if (!u) { res.status(200).json({ enabled, signedIn: false }); return; }
      const [ids, tok] = await pipeline([['SMEMBERS', `myleagues:${sub}`], ['EXISTS', `litok:${sub}`]], f);
      const lids = (ids as string[]) ?? [];
      const meta = lids.length ? await pipeline(lids.flatMap((id) => [['HMGET', `league:${id}`, 'name'], ['SCARD', `league:${id}:m`]]), f) : [];
      const leagues = lids.map((id, i) => ({ id, name: ((meta[i * 2] as string[]) ?? [])[0] ?? 'League', members: Number(meta[i * 2 + 1] ?? 0) }));
      res.status(200).json({ enabled, signedIn: true, name: u.name, first: u.first, picture: u.picture, display: u.display, codename: u.codename, canPost: u.canPost && Number(tok) === 1, leagues });
      return;
    }
    if (!sameSiteWrite(req)) { res.status(403).json({ error: 'from the game only' }); return; }
    if (!sub) { res.status(401).json({ error: 'sign in first' }); return; }
    if (req.method === 'POST') {
      const b = body(req);
      const cmds: (string | number)[][] = [];
      if (b.display === 'name' || b.display === 'codename') cmds.push(['HSET', `user:${sub}`, 'display', b.display]);
      if (typeof b.codename === 'string') b.codename = migrateCodename(b.codename);
      if (b.codename !== undefined) {
        if (!isCodename(b.codename)) { res.status(400).json({ error: 'codenames must come from the game' }); return; }
        const [owner, u] = await pipeline([['GET', `alias:${b.codename}`], ['HGET', `user:${sub}`, 'codename']], f);
        if (owner && owner !== sub) { res.status(409).json({ error: 'that codename belongs to another detective' }); return; }
        if (!u) cmds.push(['SET', `alias:${b.codename}`, sub], ['HSET', `user:${sub}`, 'codename', b.codename as string]);
      }
      if (cmds.length) await pipeline(cmds, f);
      const u = await getUser(sub, f);
      res.status(200).json({ ok: true, display: u?.display, codename: u?.codename });
      return;
    }
    if (req.method === 'DELETE') {
      const u = await getUser(sub, f);
      const [ids] = await pipeline([['SMEMBERS', `myleagues:${sub}`]], f);
      const cmds: (string | number)[][] = [];
      for (const id of (ids as string[]) ?? []) {
        if (u?.codename) cmds.push(['SREM', `league:${id}:m`, u.codename]);
        const [owner] = await pipeline([['HGET', `league:${id}`, 'owner']], f);
        if (owner === sub) cmds.push(['HSET', `league:${id}`, 'owner', '', 'name', 'A league']);
      }
      cmds.push(['DEL', `user:${sub}`, `litok:${sub}`, `myleagues:${sub}`]);
      if (u?.codename) cmds.push(['DEL', `alias:${u.codename}`]);
      await pipeline(cmds, f);
      await endSession(req, res, f);
      res.status(200).json({ ok: true });
      return;
    }
    res.status(405).json({ error: 'GET, POST or DELETE' });
  } catch {
    res.status(503).json({ error: 'accounts are busy; try again' });
  }
}

export default function handler(req: Req, res: Res): Promise<void> { return handle(req, res); }
