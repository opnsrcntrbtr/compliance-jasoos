// The shared leaderboard. The game works fully without it; submitting is always the player's choice.
import type { Attempt } from './engine/engine';

export const API = (import.meta.env.VITE_LEADERBOARD_API as string | undefined) ?? 'https://api.play.ainpm.in';

export interface BoardRow { codename: string; score: number; rank: number }
export interface SubmitResult { ok: boolean; score?: number; total?: number; rank?: number; error?: string }

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetch(`${API}${path}`, { ...init, signal: ctl.signal, headers: { 'content-type': 'application/json' } });
    const body = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
    return body;
  } finally { clearTimeout(t); }
}

export async function submitScore(codename: string, caseId: string, score: number, found: string[], attempts: Attempt[]): Promise<SubmitResult> {
  try {
    return await call<SubmitResult>('/api/score', { method: 'POST', body: JSON.stringify({ v: 1, codename, caseId, score, found, attempts }) });
  } catch (e) {
    return { ok: false, error: (e as Error).name === 'AbortError' ? 'The leaderboard did not answer in time.' : (e as Error).message };
  }
}

export async function fetchBoard(board: string, limit = 50): Promise<{ rows: BoardRow[]; error?: string }> {
  try {
    const r = await call<{ rows: BoardRow[] }>(`/api/leaderboard?board=${encodeURIComponent(board)}&limit=${limit}`);
    return { rows: r.rows ?? [] };
  } catch (e) {
    return { rows: [], error: (e as Error).message };
  }
}
