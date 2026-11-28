// Tiny request/response types so the handlers run on Vercel's Node runtime and in unit tests alike.
export interface Req { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown; query?: Record<string, string | string[] | undefined> }
export interface Res { status(code: number): Res; setHeader(k: string, v: string | string[]): Res | void; json(body: unknown): void; end(): void }

const ALLOWED = ['https://play.ainpm.in', 'http://localhost:5173', 'http://localhost:4173', 'http://localhost:4400'];
export const GAME_ORIGIN = 'https://play.ainpm.in';

/** CORS for the game's own origins, with credentials (the session cookie). Returns true when a preflight was answered. */
export function cors(req: Req, res: Res): boolean {
  const origin = String(req.headers.origin ?? '');
  if (ALLOWED.includes(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Access-Control-Allow-Credentials', 'true'); }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Access-Control-Max-Age', '86400');
  if (req.method === 'OPTIONS') { res.status(204).end(); return true; }
  return false;
}

/** Reject state-changing requests from other sites (the session cookie is SameSite=Lax, this is a second line). */
export function sameSiteWrite(req: Req): boolean {
  const origin = String(req.headers.origin ?? '');
  return !origin || ALLOWED.includes(origin);
}

export function clientIp(req: Req): string {
  const fwd = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
  return fwd || String(req.headers['x-real-ip'] ?? 'unknown');
}

export const one = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] : v ?? '');

export function body(req: Req): Record<string, unknown> {
  try { return (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {}) as Record<string, unknown>; } catch { return {}; }
}

export function cookies(req: Req): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of one(req.headers.cookie).split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function redirect(res: Res, location: string): void {
  res.setHeader('Location', location);
  res.setHeader('Cache-Control', 'no-store');
  res.status(302).end();
}
