// Progress lives only in this browser. No server, no tracking.
export interface Progress { [caseId: string]: { solved: boolean; score: number; strikes: number; at: string } }
const KEY = 'cd-progress-v1';
const PREFS = 'cd-prefs-v1';

export function loadProgress(): Progress {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Progress; } catch { return {}; }
}
export function saveResult(caseId: string, solved: boolean, score: number, strikes: number): void {
  try {
    const p = loadProgress();
    const prev = p[caseId];
    if (!prev || score >= prev.score) p[caseId] = { solved, score, strikes, at: new Date().toISOString() };
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch { /* storage may be blocked; play still works */ }
}
export function exportProgress(): string { return JSON.stringify(loadProgress(), null, 2); }

export interface Prefs { useNano: boolean }
export function loadPrefs(): Prefs {
  try { return { useNano: true, ...(JSON.parse(localStorage.getItem(PREFS) ?? '{}') as Partial<Prefs>) }; } catch { return { useNano: true }; }
}
export function savePrefs(p: Prefs): void { try { localStorage.setItem(PREFS, JSON.stringify(p)); } catch { /* ignore */ } }
