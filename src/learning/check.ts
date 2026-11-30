// Checks on practice material. Type imports only: the build script runs this file with Node's type stripping.
// These checks catch broken references and invented specifics. They cannot tell whether an answer is right.
import type { Case } from '../engine/types';
import type { CasePack, FixOption, LearningBundle, LinkCard, PlainRule, Question } from './types';

const LINE_WORDS = 25, LABEL_WORDS = 12;
const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
const blank = (t: unknown) => typeof t !== 'string' || !t.trim();
const repeated = (ids: string[]) => new Set(ids).size !== ids.length;

const numbers = (t: string) => (t.match(/\d[\d,]*(\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, ''));
const REFERENCES = [
  /\b(?:sebi|rbi|cert-in|certin|dpdp|meity|irdai)\b/gi,
  /\b(?:sections?|regulations?|reg\.|paragraphs?|paras?|clauses?|rules?)\s+\d+[A-Z]?\b/gi,
  /\b[A-Z][A-Za-z]+ Act\b/g,
];

/** Numbers, regulator names and legal references that appear in `text` but nowhere in `source`. */
export function inventedSpecifics(text: string, source: string): string[] {
  const known = new Set(numbers(source));
  const low = source.toLowerCase();
  const found = numbers(text).filter((n) => !known.has(n)).map((n) => `the number ${n}`);
  for (const re of REFERENCES) for (const m of text.match(re) ?? []) if (!low.includes(m.toLowerCase())) found.push(`“${m}”`);
  return [...new Set(found)];
}

function questionProblems(q: Question, name: string): string[] {
  const out: string[] = [];
  if (blank(q.id) || blank(q.q)) out.push(`${name} needs an id and a question`);
  if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4) return [...out, `${name} needs 2 to 4 options`];
  if (q.options.filter((o) => o.right === true).length !== 1) out.push(`${name} needs exactly one right option`);
  if (q.options.some((o) => blank(o.text) || blank(o.why))) out.push(`${name}: every option needs text and a reason`);
  return out;
}

export function packProblems(pack: CasePack, cases: Case[], rules: PlainRule[]): string[] {
  const c = cases.find((x) => x.id === pack.caseId);
  if (!c) return [`unknown case “${pack.caseId}”`];
  const rule = rules.find((r) => r.id === c.solution.rule);
  if (!rule) return [`the case’s rule ${c.solution.rule} is not in the rule book`];
  const out: string[] = [];
  const drafted: string[] = [];

  if (pack.link !== null) {
    const { parts = [], cards = [] } = pack.link ?? {};
    if (parts.length < 2 || parts.length > 3) out.push('linking needs 2 or 3 parts');
    if (cards.length < 2 || cards.length > 3) out.push('linking needs 2 or 3 cards');
    if (repeated(parts.map((p) => p.id)) || parts.some((p) => blank(p.id) || p.id === 'none')) out.push('part ids must be distinct and not “none”');
    for (const p of parts) {
      if (blank(p.label) || words(p.label) > LABEL_WORDS) out.push(`part ${p.id} needs a label of at most ${LABEL_WORDS} words`);
      if (blank(p.span) || !rule.summary.includes(p.span)) out.push(`part ${p.id}: its words are not in the rule summary, word for word`);
      drafted.push(p.label);
    }
    if (repeated(cards.map((x) => x.factId))) out.push('a card is asked twice');
    for (const x of cards) {
      if (!c.facts.some((f) => f.id === x.factId) || !c.solution.proof.includes(x.factId)) out.push(`card ${x.factId} is not one of the case’s proof cards`);
      if (x.answer !== 'none' && !parts.some((p) => p.id === x.answer)) out.push(`card ${x.factId} answers with a part that does not exist`);
      if (blank(x.why)) out.push(`card ${x.factId} needs a reason`);
      drafted.push(x.why);
    }
    if (new Set(cards.map((x) => x.answer).filter((a) => a !== 'none')).size < 2) out.push('fewer than two parts are in use: set link to null');
  }

  const fixes = pack.fixes ?? [];
  if (fixes.length !== 4 || fixes.filter((f) => f.fixes === true).length !== 2) out.push('fixes need exactly 4 options, 2 that fix the cause and 2 that do not');
  if (repeated(fixes.map((f) => f.id)) || fixes.some((f) => blank(f.id) || blank(f.text) || blank(f.why))) out.push('every fix needs a distinct id, text and a reason');
  for (const f of fixes) drafted.push(f.text, f.why);

  const recall = pack.recall ?? [];
  if (recall.length !== 2) out.push('two recall questions are needed');
  const questions: Question[] = [...recall, ...(pack.scenario ? [pack.scenario] : [])];
  if (!pack.scenario || blank(pack.scenario.story) || blank(pack.scenario.same)) out.push('the new situation needs a story and what it shares with the case');
  else drafted.push(pack.scenario.story, pack.scenario.same);
  questions.forEach((q, i) => out.push(...questionProblems(q, `question ${i + 1}`)));
  if (repeated(questions.map((q) => q.id))) out.push('question ids must be distinct');
  for (const q of questions) drafted.push(q.q ?? '', ...(q.options ?? []).flatMap((o) => [o.text, o.why]));

  const invented = inventedSpecifics(drafted.filter(Boolean).join('\n'), JSON.stringify([rule, c]));
  if (invented.length) out.push(`drafted text has ${invented.join(', ')}, which the rule and case do not`);
  return out;
}

export function inShortProblems(lines: Record<string, string>, rules: PlainRule[]): string[] {
  return Object.entries(lines).flatMap(([id, line]) => {
    const rule = rules.find((r) => r.id === id);
    if (!rule) return [`${id}: no such rule`];
    if (blank(line)) return [`${id}: the line is empty`];
    const out = words(line) > LINE_WORDS ? [`${id}: longer than ${LINE_WORDS} words`] : [];
    const invented = inventedSpecifics(line, JSON.stringify({ ...rule, inShort: undefined }));
    return invented.length ? [...out, `${id}: has ${invented.join(', ')}, which the rule does not`] : out;
  });
}

/**
 * The plain line to show for a rule in a case, or null. A case shows lines only when every rule it
 * offers has one, so that a line never singles out the answer. `draftLines` is empty in normal builds.
 */
export function plainLine(c: Case, ruleId: string, rules: PlainRule[], draftLines: Record<string, string>): { line: string; draft: boolean } | null {
  const of = (id: string) => draftLines[id] ?? rules.find((r) => r.id === id)?.inShort;
  if (!c.rules.includes(ruleId) || c.rules.some((id) => !of(id))) return null;
  const line = of(ruleId)!;
  return { line, draft: line !== rules.find((r) => r.id === ruleId)?.inShort };
}

/** The case's practice pack, or null if it is missing or points at anything that no longer exists. */
export function usablePack(c: Case, bundle: LearningBundle): (CasePack & { draft: boolean }) | null {
  const p = bundle.packs[c.id];
  try {
    if (!p || p.fixes.length !== 4 || p.recall.length !== 2 || !p.scenario?.story) return null;
    if (![...p.recall, p.scenario].every((q) => q.options.length >= 2)) return null;
    if (p.link !== null && !p.link.cards.every((x) => c.facts.some((f) => f.id === x.factId) && (x.answer === 'none' || p.link!.parts.some((part) => part.id === x.answer)))) return null;
    return p;
  } catch { return null; }
}

export function fixesResult(fixes: FixOption[], picked: string[]): { id: string; picked: boolean; fixes: boolean; why: string }[] {
  return fixes.map((f) => ({ id: f.id, picked: picked.includes(f.id), fixes: f.fixes, why: f.why }));
}

export function linkResult(cards: LinkCard[], picks: Record<string, string>): { factId: string; picked: string; answer: string; ok: boolean; why: string }[] {
  return cards.map((x) => ({ factId: x.factId, picked: picks[x.factId] ?? '', answer: x.answer, ok: picks[x.factId] === x.answer, why: x.why }));
}
