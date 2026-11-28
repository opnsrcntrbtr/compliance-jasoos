import { cors, type Req, type Res } from '../lib/http.js';
import { redisConfig } from '../lib/redis.js';
import { CASES } from '../lib/shared/cases.js';

export default function handler(req: Req, res: Res): void {
  if (cors(req, res)) return;
  res.status(200).json({ ok: true, storage: redisConfig() ? 'configured' : 'missing', cases: CASES.length });
}
