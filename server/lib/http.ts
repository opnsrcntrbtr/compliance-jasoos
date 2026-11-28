// Tiny request/response types so the handlers run on Vercel's Node runtime and in unit tests alike.
export interface Req { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown; query?: Record<string, string | string[] | undefined> }
export interface Res { status(code: number): Res; setHeader(k: string, v: string): Res | void; json(body: unknown): void; end(): void }

const ALLOWED = ['https://play.ainpm.in', 'http://localhost:5173', 'http://localhost:4173', 'http://localhost:4400'];

/** CORS for the game's own origins. Returns true when the request is fully handled (preflight). */
export function cors(req: Req, res: Res): boolean {
  const origin = String(req.headers.origin ?? '');
  if (ALLOWED.includes(origin)) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Access-Control-Max-Age', '86400');
  if (req.method === 'OPTIONS') { res.status(204).end(); return true; }
  return false;
}

export function clientIp(req: Req): string {
  const fwd = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
  return fwd || String(req.headers['x-real-ip'] ?? 'unknown');
}

export const one = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] : v ?? '');
