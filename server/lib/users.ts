// Player accounts (only for players who sign in with LinkedIn) and display names on boards.
import { pipeline } from './redis.js';

export interface User { sub: string; name: string; first: string; picture: string; display: 'pending' | 'name' | 'codename'; codename: string; canPost: boolean }

export async function getUser(sub: string, f: typeof fetch): Promise<User | null> {
  const [flat] = await pipeline([['HGETALL', `user:${sub}`]], f);
  const a = (flat as string[]) ?? [];
  if (!a.length) return null;
  const m: Record<string, string> = {};
  for (let i = 0; i < a.length; i += 2) m[a[i]] = a[i + 1];
  return { sub, name: m.name ?? '', first: m.first ?? '', picture: m.picture ?? '', display: (m.display as User['display']) ?? 'pending', codename: m.codename ?? '', canPost: m.canPost === '1' };
}

export interface Named { name?: string; picture?: string; verified?: boolean }

/** For each codename, the LinkedIn name and photo if its owner opted in to show them. */
export async function namesFor(codenames: string[], f: typeof fetch): Promise<Record<string, Named>> {
  const uniq = [...new Set(codenames)];
  if (!uniq.length) return {};
  const subs = (await pipeline(uniq.map((c) => ['GET', `alias:${c}`]), f)) as (string | null)[];
  const owned = uniq.map((c, i) => [c, subs[i]] as const).filter(([, s]) => !!s) as [string, string][];
  if (!owned.length) return {};
  const info = (await pipeline(owned.map(([, s]) => ['HMGET', `user:${s}`, 'display', 'name', 'picture']), f)) as (string | null)[][];
  const out: Record<string, Named> = {};
  owned.forEach(([c], i) => {
    const [display, name, picture] = info[i] ?? [];
    out[c] = display === 'name' && name ? { name, picture: picture || undefined, verified: true } : { verified: true };
  });
  return out;
}
