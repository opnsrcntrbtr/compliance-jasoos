// Sessions and secrets for optional Sign in with LinkedIn.
// - The session is a random token in an HttpOnly, Secure, SameSite=Lax cookie on api.play.ainpm.in;
//   Redis stores only its SHA-256 hash.
// - LinkedIn access tokens (kept only when the player allowed posting) are AES-GCM encrypted with a key
//   derived from the LinkedIn client secret, so a database leak alone does not expose them.
import { cookies, type Req, type Res } from './http.js';
import { pipeline } from './redis.js';

declare const process: { env: Record<string, string | undefined> };
const enc = new TextEncoder();
const subtle = globalThis.crypto.subtle;

export const SESSION_COOKIE = 'cd_sess';
export const SESSION_DAYS = 30;

export interface LinkedInConfig { clientId: string; clientSecret: string; redirectUri: string; version: string }
export function linkedInConfig(): LinkedInConfig | null {
  const clientId = process.env.LINKEDIN_CLIENT_ID, clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return {
    clientId, clientSecret,
    redirectUri: process.env.LINKEDIN_REDIRECT_URI ?? 'https://api.play.ainpm.in/api/auth/linkedin/callback',
    version: process.env.LINKEDIN_VERSION ?? '202608',
  };
}

function b64url(b: ArrayBuffer | Uint8Array): string {
  const a = b instanceof Uint8Array ? b : new Uint8Array(b);
  let s = ''; for (const x of a) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(new ArrayBuffer(bin.length)); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export function randomToken(bytes = 32): string { const a = new Uint8Array(bytes); globalThis.crypto.getRandomValues(a); return b64url(a); }
export async function sha256(s: string): Promise<string> { return b64url(await subtle.digest('SHA-256', enc.encode(s))); }

async function key(secret: string): Promise<CryptoKey> {
  // The label keeps the game's former name on purpose: changing it would make stored tokens unreadable.
  const raw = await subtle.digest('SHA-256', enc.encode(`compliance-detective:token-key:${secret}`));
  return subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
export async function encrypt(plain: string, secret: string): Promise<string> {
  const iv = new Uint8Array(12); globalThis.crypto.getRandomValues(iv);
  const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, await key(secret), enc.encode(plain));
  return `${b64url(iv)}.${b64url(ct)}`;
}
export async function decrypt(box: string, secret: string): Promise<string | null> {
  try {
    const [iv, ct] = box.split('.').map(fromB64url);
    const pt = await subtle.decrypt({ name: 'AES-GCM', iv }, await key(secret), ct);
    return new TextDecoder().decode(pt);
  } catch { return null; }
}

export function sessionCookie(token: string, maxAgeSec: number): string {
  return `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; Secure; SameSite=Lax`;
}

export async function createSession(res: Res, sub: string, fetchImpl: typeof fetch): Promise<void> {
  const token = randomToken();
  await pipeline([['SET', `sess:${await sha256(token)}`, sub, 'EX', SESSION_DAYS * 86400]], fetchImpl);
  res.setHeader('Set-Cookie', sessionCookie(token, SESSION_DAYS * 86400));
}

/** The LinkedIn member id (OIDC `sub`) of the signed-in player, or null. */
export async function currentUser(req: Req, fetchImpl: typeof fetch): Promise<string | null> {
  const token = cookies(req)[SESSION_COOKIE];
  if (!token || token.length < 20) return null;
  const [sub] = await pipeline([['GET', `sess:${await sha256(token)}`]], fetchImpl);
  return typeof sub === 'string' && sub ? sub : null;
}

export async function endSession(req: Req, res: Res, fetchImpl: typeof fetch): Promise<void> {
  const token = cookies(req)[SESSION_COOKIE];
  if (token) await pipeline([['DEL', `sess:${await sha256(token)}`]], fetchImpl);
  res.setHeader('Set-Cookie', sessionCookie('', 0));
}
