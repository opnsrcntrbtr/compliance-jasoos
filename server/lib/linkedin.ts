// LinkedIn calls: OpenID Connect sign-in, and posting a document (the case-file PDF) for a member.
// Docs: Sign In with LinkedIn using OpenID Connect; Posts API; Documents API (w_member_social).
import type { LinkedInConfig } from './auth.js';

export const SCOPES = { basic: ['openid', 'profile'], post: ['openid', 'profile', 'w_member_social'] } as const;
export type ScopeSet = keyof typeof SCOPES;

export function authorizeUrl(cfg: LinkedInConfig, state: string, scope: ScopeSet): string {
  const q = new URLSearchParams({ response_type: 'code', client_id: cfg.clientId, redirect_uri: cfg.redirectUri, state, scope: SCOPES[scope].join(' ') });
  return `https://www.linkedin.com/oauth/v2/authorization?${q}`;
}

export interface TokenSet { access_token: string; expires_in: number; scope?: string }
export async function exchangeCode(cfg: LinkedInConfig, code: string, f: typeof fetch): Promise<TokenSet> {
  const res = await f('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: cfg.redirectUri, client_id: cfg.clientId, client_secret: cfg.clientSecret }).toString(),
  });
  if (!res.ok) throw new Error(`token exchange failed (${res.status})`);
  return (await res.json()) as TokenSet;
}

export interface UserInfo { sub: string; name?: string; given_name?: string; family_name?: string; picture?: string }
export async function userInfo(token: string, f: typeof fetch): Promise<UserInfo> {
  const res = await f('https://api.linkedin.com/v2/userinfo', { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`userinfo failed (${res.status})`);
  const u = (await res.json()) as UserInfo;
  if (!u.sub) throw new Error('userinfo had no member id');
  return u;
}

const rest = (cfg: LinkedInConfig, token: string, extra: Record<string, string> = {}) => ({
  authorization: `Bearer ${token}`, 'LinkedIn-Version': cfg.version, 'X-Restli-Protocol-Version': '2.0.0', 'content-type': 'application/json', ...extra,
});

export class LinkedInError extends Error { constructor(msg: string, public status: number) { super(msg); } }
async function check(res: Response, what: string): Promise<void> {
  if (res.ok) return;
  let detail = '';
  try { detail = ((await res.json()) as { message?: string }).message ?? ''; } catch { /* ignore */ }
  throw new LinkedInError(`${what} failed (${res.status})${detail ? `: ${detail}` : ''}`, res.status);
}

export type Sleep = (ms: number) => Promise<void>;
const realSleep: Sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * LinkedIn processes an uploaded PDF before a post can show it. Until the document is AVAILABLE the
 * post page says "Post not found" and comments are refused, so wait for it (up to `maxMs`).
 * Returns true once AVAILABLE, false if still processing at the deadline. Throws if processing failed.
 */
export async function waitForDocument(cfg: LinkedInConfig, token: string, urn: string, f: typeof fetch, sleep: Sleep = realSleep, maxMs = 30_000, stepMs = 1_500): Promise<boolean> {
  for (let waited = 0; waited <= maxMs; waited += stepMs) {
    const res = await f(`https://api.linkedin.com/rest/documents/${encodeURIComponent(urn)}`, { headers: rest(cfg, token) });
    if (res.ok) {
      const { status } = (await res.json()) as { status?: string };
      if (status === 'AVAILABLE') return true;
      if (status === 'PROCESSING_FAILED') throw new LinkedInError('LinkedIn could not process the carousel PDF', 502);
    }
    await sleep(stepMs);
  }
  return false;
}

export interface Posted { urn: string; ready: boolean }
/** Upload a PDF for the member, wait for LinkedIn to process it, and publish it as a document post. */
export async function postDocument(cfg: LinkedInConfig, token: string, sub: string, pdf: Uint8Array, title: string, commentary: string, f: typeof fetch, sleep: Sleep = realSleep): Promise<Posted> {
  const owner = `urn:li:person:${sub}`;
  const init = await f('https://api.linkedin.com/rest/documents?action=initializeUpload', { method: 'POST', headers: rest(cfg, token), body: JSON.stringify({ initializeUploadRequest: { owner } }) });
  await check(init, 'document upload start');
  const { value } = (await init.json()) as { value: { uploadUrl: string; document: string } };
  const up = await f(value.uploadUrl, { method: 'PUT', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/octet-stream' }, body: pdf as unknown as BodyInit });
  await check(up, 'document upload');
  const ready = await waitForDocument(cfg, token, value.document, f, sleep);
  const post = await f('https://api.linkedin.com/rest/posts', {
    method: 'POST', headers: rest(cfg, token),
    body: JSON.stringify({
      author: owner, commentary, visibility: 'PUBLIC',
      distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
      content: { media: { title, id: value.document } },
      lifecycleState: 'PUBLISHED', isReshareDisabledByAuthor: false,
    }),
  });
  await check(post, 'post');
  const urn = post.headers.get('x-restli-id') ?? post.headers.get('x-linkedin-id');
  if (!urn) throw new LinkedInError('post created but LinkedIn returned no id', 502);
  return { urn, ready };
}

/**
 * Add the first comment (the links). A brand-new post can refuse comments for a few seconds, so retry.
 * Best effort: the post already exists if this fails, and the game shows the text to paste instead.
 */
export async function addComment(cfg: LinkedInConfig, token: string, sub: string, postUrn: string, text: string, f: typeof fetch, sleep: Sleep = realSleep, tries = 4, stepMs = 2_500): Promise<boolean> {
  for (let i = 0; i < tries; i++) {
    if (i) await sleep(stepMs);
    const res = await f(`https://api.linkedin.com/rest/socialActions/${encodeURIComponent(postUrn)}/comments`, {
      method: 'POST', headers: rest(cfg, token), body: JSON.stringify({ actor: `urn:li:person:${sub}`, object: postUrn, message: { text } }),
    });
    if (res.ok) return true;
    if (res.status === 401 || res.status === 403) return false; // retrying will not help
  }
  return false;
}

export const postUrl = (urn: string): string => `https://www.linkedin.com/feed/update/${urn}/`;
