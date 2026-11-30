// Progress lives in this browser. Best scores are posted to the leaderboard under your codename
// (automatic by default; switch off in Settings). Nothing else leaves the device.
import { deleteLearning, loadLearning } from './learning/record';
import { compareProof } from './engine/feedback';
import { RATES } from './audio/speech';
import type { Case } from './engine/types';
import type { Attempt } from './engine/engine';
import { isCodename, migrateCodename, randomCodename } from './engine/codename';

export interface CaseResult {
  solved: boolean;
  score: number;
  strikes: number;
  hints?: number;
  clean?: boolean; // solved with no strikes and no hints
  mainRule?: boolean; // named the main rule, not a partial-credit one
  at: string;
  /** Log of the best run, so the leaderboard server can replay it. */
  found?: string[];
  attempts?: Attempt[];
  submitted?: number; // score last accepted by the leaderboard
  pending?: boolean; // a best that still needs posting
}
export interface Progress { [caseId: string]: CaseResult }
export interface Run { caseId: string; at: string; solved: boolean; clean: boolean; score: number }

const KEY = 'cd-progress-v1';
const RUNS = 'cd-runs-v1';
const HISTORY = 'cd-history-v1';
const PREFS = 'cd-prefs-v1';
const PROFILE = 'cd-profile-v1';
const FIRST = 'cd-first-v1';

const read = <T,>(k: string, d: T): T => { try { return (JSON.parse(localStorage.getItem(k) ?? 'null') as T) ?? d; } catch { return d; } };
const write = (k: string, v: unknown): void => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage may be blocked; play still works */ } };

export const loadProgress = (): Progress => read<Progress>(KEY, {});
export const loadRuns = (): Run[] => read<Run[]>(RUNS, []);
export const loadHistory = (): { at: string; total: number }[] => read(HISTORY, []);

export interface RunInput { solved: boolean; score: number; strikes: number; hints: number; mainRule: boolean; found: string[]; attempts: Attempt[] }

/**
 * Record a finished case. Keeps the best result per case, and replaces an equal score that has no
 * replay log (results saved before v0.2), so it can still reach the leaderboard.
 */
export function saveResult(caseId: string, r: RunInput): { best: boolean } {
  const p = loadProgress();
  const prev = p[caseId];
  const clean = r.solved && r.strikes === 0 && r.hints === 0;
  const best = !prev
    || r.score > prev.score
    || (!prev.solved && r.solved)
    || (r.solved && r.score === prev.score && !prev.attempts);
  if (best) {
    p[caseId] = {
      solved: r.solved, score: r.score, strikes: r.strikes, hints: r.hints, clean, mainRule: r.mainRule,
      at: new Date().toISOString(), found: r.found, attempts: r.attempts,
      submitted: prev?.submitted, pending: r.solved,
    };
    write(KEY, p);
  }
  const runs = loadRuns();
  runs.push({ caseId, at: new Date().toISOString(), solved: r.solved, clean, score: r.score });
  write(RUNS, runs.slice(-200));
  if (best && r.solved) {
    const h = loadHistory();
    h.push({ at: new Date().toISOString(), total: totalScore(p) });
    write(HISTORY, h.slice(-100));
  }
  return { best: best && r.solved };
}

export function markSubmitted(caseId: string, score: number): void {
  const p = loadProgress();
  if (p[caseId]) { p[caseId].submitted = score; p[caseId].pending = false; write(KEY, p); }
}
/** Solved bests with a replay log that the board has not accepted yet. */
export const unposted = (p: Progress = loadProgress()): string[] =>
  Object.entries(p).filter(([, r]) => r.solved && r.attempts && (r.submitted ?? -1) < r.score).map(([id]) => id);
/** Solved results saved before replay logs existed: they must be replayed to reach the board. */
export const legacy = (p: Progress = loadProgress()): string[] => Object.entries(p).filter(([, r]) => r.solved && !r.attempts).map(([id]) => id);

export const totalScore = (p: Progress = loadProgress()): number => Object.values(p).reduce((a, r) => a + (r.solved ? r.score : 0), 0);

export function exportProgress(): string {
  return JSON.stringify({ exportedAt: new Date().toISOString(), profile: loadProfile(), progress: loadProgress(), runs: loadRuns(), history: loadHistory(), firstTries: loadFirstTries(), practice: loadLearning(), prefs: loadPrefs() }, null, 2);
}
export function resetProgress(): void {
  for (const k of [KEY, RUNS, HISTORY, FIRST]) { try { localStorage.removeItem(k); } catch { /* ignore */ } }
  deleteLearning();
}

// ---------- profile: a generated codename, never free text ----------
export interface Profile { codename: string; locked: boolean } // locked once a score is on the shared board
export function loadProfile(): Profile {
  const p = read<Profile | null>(PROFILE, null);
  if (p && p.codename && !isCodename(p.codename)) { // pre-v0.6 codename: move to the Hinglish lists
    const moved = migrateCodename(p.codename);
    if (isCodename(moved)) { const next = { ...p, codename: moved }; saveProfile(next); return next; }
  }
  if (p && isCodename(p.codename)) return p;
  const fresh = { codename: randomCodename(), locked: false };
  saveProfile(fresh);
  return fresh;
}
export const saveProfile = (p: Profile): void => write(PROFILE, p);
export function rerollCodename(): Profile {
  const p = loadProfile();
  if (p.locked) return p;
  const next = { codename: randomCodename(), locked: false };
  saveProfile(next);
  return next;
}

export interface Prefs { useNano: boolean; motion: boolean; autoPost: boolean; tutorialDone: boolean; seenBadges: string[]; readAloud: boolean; googleVoices: boolean; googleGuide: boolean; autoRead: boolean; rate: number; voiceName: string; guide: boolean; guideSeen: string[] }
const BASE: Prefs = { useNano: true, motion: true, autoPost: true, tutorialDone: false, seenBadges: [], readAloud: false, googleVoices: false, googleGuide: false, autoRead: false, rate: 1, voiceName: '', guide: true, guideSeen: [] };
export const loadPrefs = (): Prefs => {
  const p = { ...BASE, ...read<Partial<Prefs>>(PREFS, {}) };
  // Speech settings are on only when saved as exactly true.
  return { ...p, readAloud: p.readAloud === true, googleVoices: p.googleVoices === true, googleGuide: p.googleGuide === true, autoRead: p.autoRead === true, voiceName: typeof p.voiceName === 'string' ? p.voiceName : '',
    guide: p.guide !== false, guideSeen: Array.isArray(p.guideSeen) ? p.guideSeen.filter((x): x is string => typeof x === 'string') : [] };
};
export const voiceRate = (): number => { const r = loadPrefs().rate; return (RATES as readonly number[]).includes(r) ? r : 1; };
export const savePrefs = (p: Partial<Prefs>): void => write(PREFS, { ...loadPrefs(), ...p });

// ---------- learning record: the first accusation on each case. Stays in this browser; nothing here is sent. ----------
export interface FirstTry { at: string; culprit: string; rule: string; proof: string[]; hints: number }
export type FirstTries = Record<string, FirstTry>;
export const loadFirstTries = (): FirstTries => read<FirstTries>(FIRST, {});

/** Freeze a first accusation. Returns false for practice: already recorded, or the case was finished before. */
export function recordFirstTry(caseId: string, t: Omit<FirstTry, 'at'>): boolean {
  const all = loadFirstTries();
  if (all[caseId] || loadProgress()[caseId] || loadRuns().some((r) => r.caseId === caseId)) return false;
  all[caseId] = { at: new Date().toISOString(), culprit: t.culprit, rule: t.rule, proof: [...t.proof], hints: t.hints };
  write(FIRST, all);
  return true;
}

export function skillSummary(all: FirstTries, cases: Case[]) {
  const sum = { cases: 0, culpritRight: 0, ruleRight: 0, keyPinned: 0, keyTotal: 0, extraPinned: 0, withHints: 0 };
  for (const c of cases) {
    const t = all[c.id];
    if (!t) continue;
    const cmp = compareProof(c, t.proof);
    sum.cases += 1;
    if (t.culprit === c.solution.culprit) sum.culpritRight += 1;
    if (t.rule === c.solution.rule) sum.ruleRight += 1;
    sum.keyPinned += cmp.key.length;
    sum.keyTotal += c.solution.proof.length;
    sum.extraPinned += cmp.extra.length;
    if (t.hints > 0) sum.withHints += 1;
  }
  return sum;
}

export const exportFirstTries = (): string => JSON.stringify({ exportedAt: new Date().toISOString(), firstTries: loadFirstTries(), practice: loadLearning() }, null, 2);
export function deleteFirstTries(): void { try { localStorage.removeItem(FIRST); } catch { /* ignore */ } deleteLearning(); }
