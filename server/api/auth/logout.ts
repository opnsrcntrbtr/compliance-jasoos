// POST /api/auth/logout : end this device's session.
import { cors, sameSiteWrite, type Req, type Res } from '../../lib/http.js';
import { endSession } from '../../lib/auth.js';

export async function handle(req: Req, res: Res, f: typeof fetch = fetch): Promise<void> {
  if (cors(req, res)) return;
  if (req.method !== 'POST' || !sameSiteWrite(req)) { res.status(405).json({ error: 'POST from the game only' }); return; }
  await endSession(req, res, f);
  res.status(200).json({ ok: true });
}

export default function handler(req: Req, res: Res): Promise<void> { return handle(req, res); }
