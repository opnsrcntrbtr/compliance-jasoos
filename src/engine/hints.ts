// Paid hints, built deterministically from the case file (no model involved).
import type { Case } from './types';
import { ruleById } from '../content';

/**
 * Hint 1 points at a key piece of evidence not found yet and the witness who holds it.
 * Hint 2 strikes out the rules that do not fit, leaving the main rule (and any partial-credit rule).
 */
export function hintText(c: Case, n: number, found: string[]): string {
  if (n === 1) {
    const missing = c.solution.proof.find((id) => !found.includes(id));
    if (!missing) return 'You already hold every key card. Pin only the ones that prove the breach, then name who and which rule.';
    const fact = c.facts.find((f) => f.id === missing)!;
    const w = c.witnesses.find((x) => x.facts.includes(missing));
    return w
      ? `Missing evidence: "${fact.title}". ${w.name.split(' ')[0]} knows about it. Ask about ${fact.triggers.slice(0, 2).join(' or ')}.`
      : `Missing evidence: "${fact.title}".`;
  }
  const keep = new Set([c.solution.rule, ...(c.solution.altRules ?? [])]);
  const out = c.rules.filter((id) => !keep.has(id)).map((id) => ruleById(id)?.short ?? id);
  return `These rules do not fit what happened: ${out.join('; ')}.`;
}
