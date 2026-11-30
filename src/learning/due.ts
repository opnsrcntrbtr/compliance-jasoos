// What is due on this device now, from the material in this build and this browser's records.
import { CASES } from '../content';
import { loadProgress, loadRuns } from '../store';
import { usablePack } from './check';
import { finishedDates, loadLearning } from './record';
import { dueItems, nextDue } from './schedule';
import type { LearningBundle } from './types';

export function reviewsNow(bundle: LearningBundle, now: Date = new Date()) {
  const record = loadLearning();
  const finished = finishedDates(loadRuns(), loadProgress(), record);
  const available = new Set(CASES.filter((c) => usablePack(c, bundle)).map((c) => c.id));
  return { due: dueItems(record, finished, available, now), next: nextDue(record, finished, available, now) };
}
