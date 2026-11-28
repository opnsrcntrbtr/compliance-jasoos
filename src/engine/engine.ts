import type { Case, Fact, Witness } from './types';

export const MAX_STRIKES = 3;

export interface CaseState {
  caseId: string;
  found: string[]; // fact ids discovered, in order
  strikes: number;
  solved: boolean;
  finished: boolean; // solved, or out of strikes
  score: number;
  asked: number;
  attempts: Attempt[]; // every accusation, in order (replayed by the leaderboard server)
  hints: number; // paid hints taken (max MAX_HINTS)
}

export interface Attempt { culprit: string; rule: string; proof: string[] }

/** Score rules, shared by the game and the leaderboard server. */
export const SCORE = { base: 100, perStrike: 25, altRule: 10, hint: 10, tightProof: 5, fullProof: 5, floor: 10 } as const;
export const MAX_HINTS = 2;
export const MAX_CASE_SCORE = SCORE.base + SCORE.tightProof + SCORE.fullProof;

export function newState(c: Case): CaseState {
  return { caseId: c.id, found: [...c.exhibits], strikes: 0, solved: false, finished: false, score: 0, asked: 0, attempts: [], hints: 0 };
}

export const factById = (c: Case, id: string): Fact | undefined => c.facts.find((f) => f.id === id);

const norm = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9%\s-]/g, ' ').replace(/\s+/g, ' ')} `;

/** Does a free-typed question touch this fact? Single words must match whole words; phrases match as substrings. */
export function matchesTriggers(question: string, fact: Fact): boolean {
  const q = norm(question);
  return fact.triggers.some((t) => q.includes(` ${t.toLowerCase()} `) || (t.includes(' ') && q.includes(t.toLowerCase())));
}

/**
 * Decide which facts a turn unlocks. The model may *propose* fact ids; the engine accepts one only if
 * the witness can know it AND the question is about it. A chip (scripted question) unlocks its facts directly.
 */
export function factsForTurn(c: Case, w: Witness, question: string, proposed: string[], chipReveals?: string[]): string[] {
  if (chipReveals) return chipReveals.filter((id) => w.facts.includes(id));
  const out: string[] = [];
  for (const id of w.facts) {
    const f = factById(c, id);
    if (!f) continue;
    const touched = matchesTriggers(question, f);
    if (touched && proposed.includes(id)) out.push(id);
  }
  return out;
}

/** Best scripted answer for a free-typed question when the model is not available. */
export function scriptedAnswer(c: Case, w: Witness, question: string): { a: string; reveals: string[] } {
  let best: { a: string; reveals: string[] } | null = null;
  let bestScore = 0;
  const qn = norm(question);
  for (const line of w.script) {
    const words = norm(line.q).split(' ').filter((x) => x.length > 3);
    let score = words.filter((x) => qn.includes(` ${x} `)).length;
    for (const id of line.reveals) { const f = factById(c, id); if (f && matchesTriggers(question, f)) score += 2; }
    if (score > bestScore) { bestScore = score; best = { a: line.a, reveals: line.reveals }; }
  }
  return best && bestScore >= 2 ? best : { a: w.deflect, reveals: [] };
}

export function discover(state: CaseState, ids: string[]): string[] {
  const fresh = ids.filter((id) => !state.found.includes(id));
  state.found.push(...fresh);
  return fresh;
}

/** Score parts for a correct accusation; shown live on the case screen and as the debrief tally. */
export interface Breakdown { base: number; strikes: number; hints: number; altRule: number; tight: number; full: number; total: number }
export function breakdown(c: Case, state: Pick<CaseState, 'strikes' | 'hints'>, proof: string[], altRule = false): Breakdown {
  const s = c.solution;
  const tight = proof.length > 0 && proof.every((p) => s.proof.includes(p)) ? SCORE.tightProof : 0;
  const full = s.proof.every((p) => proof.includes(p)) ? SCORE.fullProof : 0;
  const strikes = SCORE.perStrike * state.strikes, hints = SCORE.hint * state.hints, alt = altRule ? SCORE.altRule : 0;
  const total = Math.max(SCORE.floor, SCORE.base - strikes - hints - alt) + tight + full;
  return { base: SCORE.base, strikes: -strikes, hints: -hints, altRule: -alt, tight, full, total };
}

/** Take a paid hint. Returns false when none are left or the case is over. */
export function takeHint(state: CaseState): boolean {
  if (state.finished || state.hints >= MAX_HINTS) return false;
  state.hints += 1;
  return true;
}

/** A solve with no wrong accusations and no hints. */
export const isClean = (st: Pick<CaseState, 'solved' | 'strikes' | 'hints'>): boolean => st.solved && st.strikes === 0 && st.hints === 0;

export type Verdict =
  | { kind: 'solved'; score: number; note?: string }
  | { kind: 'wrong'; reason: 'culprit' | 'rule' | 'proof'; strikesLeft: number }
  | { kind: 'out'; score: number };

export function accuse(c: Case, state: CaseState, culprit: string, rule: string, proof: string[]): Verdict {
  if (state.finished) return { kind: 'out', score: state.score };
  state.attempts.push({ culprit, rule, proof: [...proof] });
  const s = c.solution;
  const goodProof = proof.filter((p) => s.proof.includes(p) && state.found.includes(p)).length;
  const altRule = s.altRules?.includes(rule) ?? false;
  let reason: 'culprit' | 'rule' | 'proof' | null = null;
  if (culprit !== s.culprit) reason = 'culprit';
  else if (rule !== s.rule && !altRule) reason = 'rule';
  else if (goodProof < s.minProof) reason = 'proof';
  if (!reason) {
    state.solved = true;
    state.finished = true;
    const b = breakdown(c, state, proof, altRule);
    const bonus = b.tight + b.full;
    const tight = b.tight > 0, full = b.full > 0;
    state.score = b.total;
    void bonus; void tight; void full; // the debrief tally shows the proof bonus
    return { kind: 'solved', score: state.score, note: altRule ? 'Right firm and a real breach, but not the main rule. Full marks need the main rule.' : undefined };
  }
  state.strikes += 1;
  if (state.strikes >= MAX_STRIKES) {
    state.finished = true;
    state.score = 0;
    return { kind: 'out', score: 0 };
  }
  return { kind: 'wrong', reason, strikesLeft: MAX_STRIKES - state.strikes };
}

/** Numbers a witness line may contain: only those in the case text the witness can see. Guards against invented figures. */
export function allowedNumbers(c: Case, w: Witness): Set<string> {
  const text = [w.knows, w.hides, w.opener, ...w.script.map((l) => l.a), ...w.facts.map((id) => factById(c, id)?.text ?? ''), c.date, ...c.brief].join(' ');
  return new Set(text.match(/\d+(?:[.,]\d+)?/g) ?? []);
}

export function inventsNumbers(line: string, allowed: Set<string>): boolean {
  const nums = line.match(/\d+(?:[.,]\d+)?/g) ?? [];
  return nums.some((n) => !allowed.has(n));
}

/**
 * Re-run a finished case from its log. Used by the leaderboard server to check a submitted score.
 * `found` is the client's discovered facts; only real facts of this case count.
 */
export function replay(c: Case, found: string[], attempts: Attempt[], hints = 0): CaseState {
  const st = newState(c);
  st.hints = Math.max(0, Math.min(MAX_HINTS, Math.floor(Number(hints) || 0)));
  const real = new Set(c.facts.map((f) => f.id));
  discover(st, found.filter((id) => real.has(id)));
  for (const a of attempts.slice(0, MAX_STRIKES)) {
    if (st.finished) break;
    accuse(c, st, String(a.culprit), String(a.rule), (a.proof ?? []).map(String).slice(0, 12));
  }
  return st;
}
