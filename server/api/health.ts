import { cors, type Req, type Res } from '../lib/http';
import { redisConfig } from '../lib/redis';
import { CASES } from '../lib/shared/cases';

export default function handler(req: Req, res: Res): void {
  if (cors(req, res)) return;
  res.status(200).json({ ok: true, storage: redisConfig() ? 'configured' : 'missing', cases: CASES.length });
}
