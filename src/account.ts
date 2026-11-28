// Optional Sign in with LinkedIn. Everything here is opt-in; the game is fully playable without it.
import { API, call } from './leaderboard';
import { loadProfile, saveProfile } from './store';

export interface League { id: string; name: string; members: number }
export interface Me {
  enabled: boolean; signedIn: boolean;
  name?: string; first?: string; picture?: string; display?: 'pending' | 'name' | 'codename'; codename?: string; canPost?: boolean; leagues?: League[];
}

let cache: Promise<Me> | null = null;
export function getMe(fresh = false): Promise<Me> {
  if (!cache || fresh) cache = call<Me>('/api/me').catch(() => ({ enabled: false, signedIn: false }));
  return cache;
}

export const signInUrl = (scope: 'basic' | 'post', ret: string): string =>
  `${API}/api/auth/linkedin/start?scope=${scope}&ret=${encodeURIComponent(ret)}`;

export async function setDisplay(display: 'name' | 'codename'): Promise<void> {
  await call('/api/me', { method: 'POST', body: JSON.stringify({ display }) });
  cache = null;
}

/** Tie this device's codename to the account, or adopt the account's codename on a new device. */
export async function syncCodename(me: Me): Promise<string | null> {
  if (!me.signedIn) return null;
  const local = loadProfile();
  if (me.codename) {
    if (me.codename !== local.codename) saveProfile({ codename: me.codename, locked: true });
    return me.codename;
  }
  try {
    await call('/api/me', { method: 'POST', body: JSON.stringify({ codename: local.codename }) });
    saveProfile({ ...local, locked: true });
    cache = null;
    return local.codename;
  } catch (e) {
    throw new Error((e as Error).message);
  }
}

export async function signOut(): Promise<void> { await call('/api/auth/logout', { method: 'POST' }); cache = null; }
export async function deleteAccount(): Promise<void> { await call('/api/me', { method: 'DELETE' }); cache = null; }

export const getLeague = (id: string) => call<{ id: string; name: string; ownerFirst: string; members: number; joined: boolean }>(`/api/leagues?id=${encodeURIComponent(id)}`);
export async function createLeague(): Promise<{ id: string; name: string }> { const r = await call<{ id: string; name: string }>('/api/leagues', { method: 'POST', body: JSON.stringify({ action: 'create' }) }); cache = null; return r; }
export async function joinLeague(id: string): Promise<void> { await call('/api/leagues', { method: 'POST', body: JSON.stringify({ action: 'join', id }) }); cache = null; }
export async function leaveLeague(id: string): Promise<void> { await call('/api/leagues', { method: 'POST', body: JSON.stringify({ action: 'leave', id }) }); cache = null; }
export const leagueLink = (id: string): string => `https://play.ainpm.in/#/league/${id}`;

export interface PostResult { ok: boolean; url?: string; commented?: boolean; processing?: boolean; error?: string; reauth?: boolean }
export async function postToLinkedIn(caseId: string, pdf: Blob, commentary: string, comment: string): Promise<PostResult> {
  const bytes = new Uint8Array(await pdf.arrayBuffer());
  let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  try {
    const res = await fetch(`${API}/api/linkedin/post`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ caseId, pdf: btoa(bin), commentary, comment }) });
    const body = (await res.json().catch(() => ({}))) as PostResult;
    return res.ok ? body : { ok: false, error: body.error ?? `HTTP ${res.status}`, reauth: body.reauth };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
