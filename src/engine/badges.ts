// Badges are earned from saved results on this device. They never affect the score.
import type { Progress, Run } from '../store';

export interface Badge { id: string; title: string; how: string }
export const BADGES: Badge[] = [
  { id: 'first-solve', title: 'First Solve', how: 'Solve any case' },
  { id: 'clean-hands', title: 'Clean Hands', how: 'Solve a case with no wrong accusations and no hints' },
  { id: 'full-house', title: 'Full House', how: 'Score 110: pin every key card and nothing else' },
  { id: 'rule-scholar', title: 'Rule Scholar', how: 'Name the main rule in three cases' },
  { id: 'streak-3', title: 'Hot Streak', how: 'Three clean solves in a row' },
  { id: 'case-closed', title: 'Case Closed', how: 'Solve every case' },
];

/** Current streak: consecutive clean solves, counting back from the latest finished case. */
export function cleanStreak(runs: Run[]): number {
  let n = 0;
  for (let i = runs.length - 1; i >= 0; i--) { if (runs[i].clean) n++; else break; }
  return n;
}
/** Longest run of consecutive clean solves ever. */
export function bestStreak(runs: Run[]): number {
  let best = 0, cur = 0;
  for (const r of runs) { cur = r.clean ? cur + 1 : 0; best = Math.max(best, cur); }
  return best;
}

export function earnedBadges(p: Progress, runs: Run[], caseCount: number): Set<string> {
  const rs = Object.values(p);
  const solved = rs.filter((r) => r.solved);
  const out = new Set<string>();
  if (solved.length) out.add('first-solve');
  if (solved.some((r) => r.clean)) out.add('clean-hands');
  if (solved.some((r) => r.score >= 110)) out.add('full-house');
  if (solved.filter((r) => r.mainRule).length >= 3) out.add('rule-scholar');
  if (bestStreak(runs) >= 3) out.add('streak-3');
  if (solved.length >= caseCount) out.add('case-closed');
  return out;
}
