// Progress lives in this browser. The only thing that ever leaves it is a score you choose to submit.
import type { Attempt } from './engine/engine';
import { isCodename, randomCodename } from './engine/codename';

export interface CaseResult {
  solved: boolean;
  score: number;
  strikes: number;
  at: string;
  /** Log of the best run, so it can be replayed by the leaderboard server. */
  found?: string[];
  attempts?: Attempt[];
  submitted?: number; // score last accepted by the leaderboard
}
export interface Progress { [caseId: string]: CaseResult }
const KEY = 'cd-progress-v1';
const PREFS = 'cd-prefs-v1';
const PROFILE = 'cd-profile-v1';

export function loadProgress(): Progress {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Progress; } catch { return {}; }
}
function saveProgress(p: Progress): void {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage may be blocked; play still works */ }
}

/** Keep the best result per case. Returns true when this run is a new personal best. */
export function saveResult(caseId: string, solved: boolean, score: number, strikes: number, log?: { found: string[]; attempts: Attempt[] }): boolean {
  const p = loadProgress();
  const prev = p[caseId];
  const best = !prev || score > prev.score || (!prev.solved && solved);
  if (best) p[caseId] = { solved, score, strikes, at: new Date().toISOString(), ...(log ?? {}), submitted: prev?.submitted };
  saveProgress(p);
  return best && solved;
}
export function markSubmitted(caseId: string, score: number): void {
  const p = loadProgress();
  if (p[caseId]) { p[caseId].submitted = score; saveProgress(p); }
}
export const totalScore = (p: Progress = loadProgress()): number => Object.values(p).reduce((a, r) => a + (r.solved ? r.score : 0), 0);
export function exportProgress(): string { return JSON.stringify({ profile: loadProfile(), progress: loadProgress() }, null, 2); }

// ---------- profile: a generated codename, never free text ----------
export interface Profile { codename: string; locked: boolean } // locked once a score is on the shared board
export function loadProfile(): Profile {
  try {
    const p = JSON.parse(localStorage.getItem(PROFILE) ?? 'null') as Profile | null;
    if (p && isCodename(p.codename)) return p;
  } catch { /* fall through */ }
  const fresh = { codename: randomCodename(), locked: false };
  saveProfile(fresh);
  return fresh;
}
export function saveProfile(p: Profile): void { try { localStorage.setItem(PROFILE, JSON.stringify(p)); } catch { /* ignore */ } }
export function rerollCodename(): Profile {
  const p = loadProfile();
  if (p.locked) return p;
  const next = { codename: randomCodename(), locked: false };
  saveProfile(next);
  return next;
}

export interface Prefs { useNano: boolean; motion: boolean }
export function loadPrefs(): Prefs {
  const base = { useNano: true, motion: true };
  try { return { ...base, ...(JSON.parse(localStorage.getItem(PREFS) ?? '{}') as Partial<Prefs>) }; } catch { return base; }
}
export function savePrefs(p: Partial<Prefs>): void { try { localStorage.setItem(PREFS, JSON.stringify({ ...loadPrefs(), ...p })); } catch { /* ignore */ } }
