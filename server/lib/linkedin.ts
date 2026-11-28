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

/** Upload a PDF for the member and publish it as a document post. Returns the post URN. */
export async function postDocument(cfg: LinkedInConfig, token: string, sub: string, pdf: Uint8Array, title: string, commentary: string, f: typeof fetch): Promise<string> {
  const owner = `urn:li:person:${sub}`;
  const init = await f('https://api.linkedin.com/rest/documents?action=initializeUpload', { method: 'POST', headers: rest(cfg, token), body: JSON.stringify({ initializeUploadRequest: { owner } }) });
  await check(init, 'document upload start');
  const { value } = (await init.json()) as { value: { uploadUrl: string; document: string } };
  const up = await f(value.uploadUrl, { method: 'PUT', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/octet-stream' }, body: pdf as unknown as BodyInit });
  await check(up, 'document upload');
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
  return urn;
}

/** Add the first comment (the links). Best effort: the post already exists if this fails. */
export async function addComment(cfg: LinkedInConfig, token: string, sub: string, postUrn: string, text: string, f: typeof fetch): Promise<boolean> {
  const res = await f(`https://api.linkedin.com/rest/socialActions/${encodeURIComponent(postUrn)}/comments`, {
    method: 'POST', headers: rest(cfg, token), body: JSON.stringify({ actor: `urn:li:person:${sub}`, object: postUrn, message: { text } }),
  });
  return res.ok;
}

export const postUrl = (urn: string): string => `https://www.linkedin.com/feed/update/${urn}/`;
