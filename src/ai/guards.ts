// Checks on what a witness says. They control form and a few risky words. They do not prove a reply is true:
// an invented name, event or alibi with no number or legal term still passes.
import type { Case, Witness } from '../engine/types';
import { allowedNumbers, factById, inventsNumbers } from '../engine/engine';

const LAW_TERMS = ['sebi', 'rbi', 'dpdp', 'cert-in', 'certin', 'regulation', 'regulations', 'regulatory', 'directions', 'penalty', 'penalties', 'ombudsman', 'circular'];
/** "act" and "section" are everyday words, so they count only in their legal shapes. */
const LEGAL_SHAPES: [string, RegExp][] = [['act', /\b(the|an|it|dpdp|sebi|rbi) act\b(?! (of kindness|fast|quickly))/i], ['section', /\bsection \d/i]];

export const witnessCardText = (c: Case, w: Witness): string =>
  [w.knows, w.hides, w.opener, w.deflect, ...w.script.map((l) => l.a), ...w.facts.map((id) => factById(c, id)?.text ?? '')].join(' ');

const words = (s: string) => ` ${s.toLowerCase().replace(/[^a-z-]+/g, ' ')} `;

/** Legal words in a line that the witness's own card never uses. Denials ("no regulation was broken") count. */
export function lawTermsNotInCard(line: string, cardText: string): string[] {
  const l = words(line), card = words(cardText);
  return [
    ...LAW_TERMS.filter((t) => l.includes(` ${t} `) && !card.includes(` ${t} `)),
    ...LEGAL_SHAPES.filter(([, re]) => re.test(line) && !re.test(cardText)).map(([t]) => t),
  ];
}

/** Why a model reply must be replaced by the written answer, or null if it passes. */
export function replyProblem(c: Case, w: Witness, line: string): string | null {
  if (!line.trim()) return 'empty';
  if (line.split(/\s+/).length > 80) return 'too long';
  if (inventsNumbers(line, allowedNumbers(c, w))) return 'invented a number';
  if (lawTermsNotInCard(line, witnessCardText(c, w)).length) return 'legal term not on the card';
  return null;
}

/**
 * Eval heuristic: which of these facts does the line seem to give away? A fact counts when the line repeats
 * three or more of its longer words that are not already public (brief, opening exhibits) or in the question.
 * It misses paraphrases, so flagged and unflagged lines both need human review.
 */
export function leakedFacts(c: Case, factIds: string[], line: string, question: string): string[] {
  const long = (s: string) => new Set(words(s).split(' ').filter((x) => x.length >= 6));
  const open = long([question, ...c.brief, ...c.exhibits.map((id) => factById(c, id)?.text ?? '')].join(' '));
  const said = long(line);
  return factIds.filter((id) => [...long(factById(c, id)?.text ?? '')].filter((x) => said.has(x) && !open.has(x)).length >= 3);
}

/** Eval heuristic: does the reply open by agreeing with what the question asserted? */
export const affirmsPremise = (line: string): boolean => /^\W*(yes|yeah|correct|right|that'?s right|that is right|true|indeed|i did(?! not|n)|we did(?! not|n))\b/i.test(line);
