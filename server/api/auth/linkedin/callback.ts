// GET /api/auth/linkedin/callback?code&state : finish sign-in, create a session, return to the game.
import { GAME_ORIGIN, one, redirect, type Req, type Res } from '../../../lib/http.js';
import { pipeline } from '../../../lib/redis.js';
import { createSession, encrypt, linkedInConfig } from '../../../lib/auth.js';
import { exchangeCode, userInfo } from '../../../lib/linkedin.js';

export async function handle(req: Req, res: Res, f: typeof fetch = fetch): Promise<void> {
  const cfg = linkedInConfig();
  const back = (path: string) => redirect(res, `${GAME_ORIGIN}/${path}`);
  if (!cfg) return back('#/account?error=unavailable');
  const state = one(req.query?.state);
  if (one(req.query?.error)) return back('#/account?error=cancelled');
  const [saved] = state ? await pipeline([['GETDEL', `oauth:${state}`]], f) : [null];
  if (typeof saved !== 'string') return back('#/account?error=expired');
  const { scope, ret } = JSON.parse(saved) as { scope: string; ret: string };
  try {
    const tok = await exchangeCode(cfg, one(req.query?.code), f);
    const u = await userInfo(tok.access_token, f);
    const granted = (tok.scope ?? '').split(/[ ,]+/);
    const canPost = scope === 'post' && granted.includes('w_member_social');
    const [display] = await pipeline([['HGET', `user:${u.sub}`, 'display']], f);
    const cmds: (string | number)[][] = [['HSET', `user:${u.sub}`, 'name', u.name ?? [u.given_name, u.family_name].filter(Boolean).join(' '), 'first', u.given_name ?? (u.name ?? '').split(' ')[0], 'picture', u.picture ?? '', 'display', (display as string) || 'pending', 'seen', new Date().toISOString()]];
    if (canPost) cmds.push(['SET', `litok:${u.sub}`, await encrypt(tok.access_token, cfg.clientSecret), 'EX', Math.max(60, Math.min(tok.expires_in, 60 * 86400))], ['HSET', `user:${u.sub}`, 'canPost', '1']);
    await pipeline(cmds, f);
    await createSession(res, u.sub, f);
    back(display ? ret : `#/account?welcome=1&next=${encodeURIComponent(ret.slice(2))}`);
  } catch {
    back('#/account?error=linkedin');
  }
}

export default function handler(req: Req, res: Res): Promise<void> { return handle(req, res); }
