// The practice material, loaded on demand so it never joins the first download.
import type { LearningBundle } from './types';

let current: LearningBundle = { packs: {}, draftLines: {} };

/** Fetches the material once. If it cannot load, the game plays as it does without it. */
export async function loadPractice(): Promise<LearningBundle> {
  try { current = (await import('virtual:learning')).default; } catch { /* offline before it was cached: no practice */ }
  return current;
}
/** What has been loaded so far. */
export const practice = (): LearningBundle => current;
