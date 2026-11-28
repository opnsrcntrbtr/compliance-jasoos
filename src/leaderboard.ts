// The shared leaderboard. The game works fully without it. Best scores post automatically under the
// player's codename (switch off in Settings); the server replays each case log before accepting it.
import type { Attempt } from './engine/engine';
import { loadPrefs, loadProfile, loadProgress, markSubmitted, saveProfile, unposted } from './store';

export const API = (import.meta.env.VITE_LEADERBOARD_API as string | undefined) ?? 'https://api.play.ainpm.in';

export interface BoardRow { codename: string; score: number; rank: number; clean: number; name?: string; picture?: string; verified?: boolean }
export interface Board { board: string; league?: { id: string; name: string }; week: string; count: number; rows: BoardRow[]; me: { rank: number; score: number } | null; around: BoardRow[]; error?: string }
export interface SubmitResult { ok: boolean; score?: number; total?: number; rank?: number; totalRank?: number; weekTotal?: number; weekRank?: number; clean?: boolean; error?: string }
export interface Player {
  codename: string; week: string;
  total: { rank: number | null; score: number; of: number };
  weekly: { rank: number | null; score: number; of: number };
  best: Record<string, number>; clean: string[]; caseRanks: Record<string, number | null>;
}

export async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetch(`${API}${path}`, { ...init, signal: ctl.signal, credentials: 'include', headers: { 'content-type': 'application/json' } });
    const body = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
    return body;
  } catch (e) {
    throw new Error((e as Error).name === 'AbortError' ? 'the leaderboard did not answer in time' : (e as Error).message);
  } finally { clearTimeout(t); }
}

export async function submitScore(codename: string, caseId: string, score: number, found: string[], attempts: Attempt[], hints = 0): Promise<SubmitResult> {
  try {
    return await call<SubmitResult>('/api/score', { method: 'POST', body: JSON.stringify({ v: 1, codename, caseId, score, found, attempts, hints }) });
  } catch (e) { return { ok: false, error: (e as Error).message }; }
}

/** Post one case's best if it has not been accepted yet. */
export async function postCase(caseId: string): Promise<SubmitResult | null> {
  const r = loadProgress()[caseId];
  if (!r?.solved || !r.attempts || (r.submitted ?? -1) >= r.score) return null;
  const profile = loadProfile();
  const out = await submitScore(profile.codename, caseId, r.score, r.found ?? [], r.attempts, r.hints ?? 0);
  if (out.ok) {
    markSubmitted(caseId, r.score);
    if (!profile.locked) saveProfile({ ...profile, locked: true });
  }
  return out;
}

/** Retry every unposted best (for example after being offline). Quietly does nothing when auto-post is off. */
export async function postPending(): Promise<number> {
  if (!loadPrefs().autoPost) return 0;
  let n = 0;
  for (const id of unposted()) { const r = await postCase(id); if (r?.ok) n++; else if (r) break; }
  return n;
}

export async function fetchBoard(board: string, limit = 50, me?: string, weekCase?: string, league?: string): Promise<Board> {
  try {
    return await call<Board>(`/api/leaderboard?board=${encodeURIComponent(board)}&limit=${limit}${me ? `&me=${encodeURIComponent(me)}` : ''}${weekCase ? `&case=${encodeURIComponent(weekCase)}` : ''}${league ? `&league=${encodeURIComponent(league)}` : ''}`);
  } catch (e) {
    return { board, week: '', count: 0, rows: [], me: null, around: [], error: (e as Error).message };
  }
}

export async function fetchPlayer(codename: string): Promise<Player | null> {
  try { return await call<Player>(`/api/player?codename=${encodeURIComponent(codename)}`); } catch { return null; }
}
