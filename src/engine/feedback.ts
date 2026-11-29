import type { Case } from './types';

/** Authored explanation for the option the player actually chose. Never decides anything and never names the answer. */
export function wrongWhy(c: Case, reason: 'culprit' | 'rule' | 'proof', culprit: string, rule: string): string | undefined {
  if (reason === 'culprit') return c.suspects.find((s) => s.id === culprit && s.id !== c.solution.culprit)?.why;
  if (reason === 'rule') return c.ruleWhy?.[rule];
  return undefined;
}

/** The player's pins next to the authored proof. */
export function compareProof(c: Case, pinned: string[]): { key: string[]; extra: string[]; missed: string[] } {
  return {
    key: pinned.filter((id) => c.solution.proof.includes(id)),
    extra: pinned.filter((id) => !c.solution.proof.includes(id)),
    missed: c.solution.proof.filter((id) => !pinned.includes(id)),
  };
}
