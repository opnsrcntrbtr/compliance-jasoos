// What a player did in practice. Kept in this browser only; nothing here is ever sent.
// No imports from the store, which exports and clears this record.
import type { Progress, Run } from '../store';

export interface CaseLearning {
  finishedAt: string;
  link?: { at: string; picks: Record<string, string> };
  fixes?: { at: string; picks: string[] };
  steps: { at: string; questionId: string; choice: number }[];
}
export interface LearningRecord { v: 1; cases: Record<string, CaseLearning> }

const KEY = 'cd-learning-v1';
const isObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

/** Anything unreadable or from another shape counts as empty. */
export function loadLearning(): LearningRecord {
  const out: LearningRecord = { v: 1, cases: {} };
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!isObject(raw) || raw.v !== 1 || !isObject(raw.cases)) return out;
    for (const [id, c] of Object.entries(raw.cases)) {
      if (isObject(c) && typeof c.finishedAt === 'string') out.cases[id] = { ...(c as unknown as CaseLearning), steps: Array.isArray(c.steps) ? (c.steps as CaseLearning['steps']) : [] };
    }
  } catch { /* storage may be blocked or damaged; play still works */ }
  return out;
}
const save = (r: LearningRecord) => { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* storage may be blocked */ } };

function change(caseId: string, now: Date, edit: (c: CaseLearning) => boolean): boolean {
  const record = loadLearning();
  const c = (record.cases[caseId] ??= { finishedAt: now.toISOString(), steps: [] });
  const changed = edit(c);
  if (changed) save(record);
  return changed;
}

/** Notes when a case was first finished. Replays keep the first date. */
export function markFinished(caseId: string, now: Date): void {
  if (!loadLearning().cases[caseId]) change(caseId, now, () => true);
}
/** First try only. Returns false if one was already recorded. */
export const recordLink = (caseId: string, picks: Record<string, string>, now: Date): boolean =>
  change(caseId, now, (c) => { if (c.link) return false; c.link = { at: now.toISOString(), picks: { ...picks } }; return true; });
export const recordFixes = (caseId: string, picks: string[], now: Date): boolean =>
  change(caseId, now, (c) => { if (c.fixes) return false; c.fixes = { at: now.toISOString(), picks: [...picks] }; return true; });
export function recordStep(caseId: string, questionId: string, choice: number, now: Date): void {
  change(caseId, now, (c) => { c.steps.push({ at: now.toISOString(), questionId, choice }); return true; });
}

/** When each case was first finished: the practice record, else the earliest run, else the saved result (older players). */
export function finishedDates(runs: Run[], progress: Progress, record: LearningRecord = loadLearning()): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [id, p] of Object.entries(progress)) if (p.at) out[id] = p.at;
  for (const run of [...runs].sort((a, b) => b.at.localeCompare(a.at))) out[run.caseId] = run.at; // earliest wins
  for (const [id, c] of Object.entries(record.cases)) out[id] = c.finishedAt;
  return out;
}

export function deleteLearning(): void { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }
