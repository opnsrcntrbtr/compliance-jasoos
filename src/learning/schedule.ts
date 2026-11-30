// When reviews come due. Pure: the current time is always passed in.
// Gaps are calendar days where the player is: 1 after first finishing, then 6 and 14 after the step before.
// The spacing is a rule of thumb, not a researched optimum for this game.
import type { LearningRecord } from './record';
import type { CasePack, Question, Scenario } from './types';

export interface Due { caseId: string; step: 0 | 1 | 2; dueOn: Date }
export const VISIT_LIMIT = 3;
const GAPS = [1, 6, 14] as const;

/** Each unfinished case's next step and the day it falls due. Damaged or future dates are left out. */
function upcoming(record: LearningRecord, finished: Record<string, string>, available: ReadonlySet<string>, now: Date): Due[] {
  return Object.entries(finished).flatMap(([caseId, finishedAt]) => {
    if (!available.has(caseId)) return [];
    const steps = record.cases[caseId]?.steps ?? [];
    if (steps.length >= GAPS.length) return [];
    const from = new Date(steps.length ? steps[steps.length - 1].at : finishedAt);
    // A date ahead of the clock (a moved clock, damaged data) waits until the clock catches up.
    if (Number.isNaN(from.getTime()) || from > now) return [];
    const step = steps.length as Due['step'];
    return [{ caseId, step, dueOn: new Date(from.getFullYear(), from.getMonth(), from.getDate() + GAPS[step]) }];
  });
}
const oldestFirst = (a: Due, b: Due) => a.dueOn.getTime() - b.dueOn.getTime() || a.caseId.localeCompare(b.caseId);

/** What is due now: at most one step per case, longest-waiting first. */
export const dueItems = (record: LearningRecord, finished: Record<string, string>, available: ReadonlySet<string>, now: Date): Due[] =>
  upcoming(record, finished, available, now).filter((x) => x.dueOn <= now).sort(oldestFirst);

/** The next day something new falls due, or null. */
export const nextDue = (record: LearningRecord, finished: Record<string, string>, available: ReadonlySet<string>, now: Date): Date | null =>
  upcoming(record, finished, available, now).filter((x) => x.dueOn > now).sort(oldestFirst)[0]?.dueOn ?? null;

/** Step 0 asks the first recall question, step 1 the new situation, step 2 the second recall question. */
export const reviewQuestion = (pack: CasePack, step: Due['step']): Question | Scenario => (step === 1 ? pack.scenario : pack.recall[step === 0 ? 0 : 1]);
