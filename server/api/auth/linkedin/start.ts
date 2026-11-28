// GET /api/auth/linkedin/start?scope=basic|post&ret=#/path : begin Sign in with LinkedIn (OpenID Connect).
import { one, redirect, type Req, type Res } from '../../../lib/http.js';
import { pipeline } from '../../../lib/redis.js';
import { linkedInConfig, randomToken } from '../../../lib/auth.js';
import { authorizeUrl, type ScopeSet } from '../../../lib/linkedin.js';

export async function handle(req: Req, res: Res, f: typeof fetch = fetch): Promise<void> {
  const cfg = linkedInConfig();
  if (!cfg) { res.status(503).json({ error: 'Sign in with LinkedIn is not set up yet' }); return; }
  const scope: ScopeSet = one(req.query?.scope) === 'post' ? 'post' : 'basic';
  const ret = one(req.query?.ret);
  const safeRet = /^#\/[\w\-/]{0,80}$/.test(ret) ? ret : '#/account';
  const state = randomToken(24);
  await pipeline([['SET', `oauth:${state}`, JSON.stringify({ scope, ret: safeRet }), 'EX', 600]], f);
  redirect(res, authorizeUrl(cfg, state, scope));
}

export default function handler(req: Req, res: Res): Promise<void> { return handle(req, res); }
