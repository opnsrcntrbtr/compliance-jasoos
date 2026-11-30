// "Ask the guide": Gemini Nano answers questions about how to play, and nothing else.
// The model is given only game help. It never sees a case, a suspect, a solution or a rule, so it has no
// answer key to repeat. It can still guess or invent, so the question and the reply are both checked, and
// a written line is shown whenever a check fails. These checks cannot prove a reply is true.
import type { SpeechRef } from '../audio/speech';
import { CASES, RULES } from '../content';
import { GUIDE_NAME, NEXT_LINES, SCREEN_LINES, lineProblems, whatNow, type CaseSnapshot, type GuideScreen } from '../learning/guide';
import { AI_NOTE, HOW_TO_PLAY } from '../learning/how-to-play';
import { affirmsPremise, lawTermsNotInCard } from './guards';
import { createSession, type NanoSession } from './nano';

export { AI_NOTE, HOW_TO_PLAY };
export const ASK_TIMEOUT_MS = 30000;
const MAX_WORDS = 60;

const PROGRESS: Record<ReturnType<typeof whatNow>, string> = {
  ask: 'The player has not questioned anyone yet.',
  pin: 'The player has asked questions but has pinned nothing.',
  name: 'The player has pinned a card but has not chosen who is accountable.',
  rule: 'The player has chosen who is accountable but has not chosen a rule.',
  accuse: 'The player has everything needed to make an accusation.',
};

export function guideSystemPrompt(screen: GuideScreen): string {
  const { only, ...help } = HOW_TO_PLAY;
  return [
    `You are ${GUIDE_NAME}, a small guide in a detective game. You help the player use the game, and nothing else.`,
    'Everything you know about the game:',
    ...Object.values(help).map((x) => `- ${x}`),
    `- This screen: ${SCREEN_LINES[screen]}`,
    'What to do at each stage:',
    ...Object.values(NEXT_LINES).map((x) => `- ${x}`),
    'Rules for every answer:',
    '- Use only the information above. If it does not answer the question, set topic to "other".',
    '- At most two short sentences. Do not use digits unless you are giving the hint price.',
    '- Never name a person, a company, a rule or a regulator. Never mention law.',
    '- Never say or suggest who is responsible, which rule applies, or which card to pin.',
    `- For anything else, set topic to "other" and say: ${only}`,
  ].join('\n');
}

export function guideSchema(): object {
  return {
    type: 'object',
    properties: { line: { type: 'string' }, topic: { type: 'string', enum: ['how-to-play', 'screen', 'next', 'other'] } },
    required: ['line', 'topic'],
    additionalProperties: false,
  };
}

// People and firms by any one part of their name. Suspects such as "The borrower" are ordinary words, so only
// their full text counts (lineProblems checks that in replies).
const NAME_PARTS: ReadonlySet<string> = new Set([
  ...CASES.flatMap((c) => c.witnesses.flatMap((w) => w.name.split(/\s+/))),
  ...CASES.flatMap((c) => [c.firm, ...c.suspects.map((s) => s.name).filter((n) => !/^(the|whoever|nobody)\b/i.test(n))].map((n) => n.split(/\s+/)[0])),
].map((w) => w.toLowerCase()).filter((w) => w.length >= 4));
const namesSomeone = (text: string) => text.toLowerCase().split(/[^a-z]+/).some((w) => NAME_PARTS.has(w));
const JUDGING = /\b(law|laws|legal|illegal|unlawful|breach\w*|violat\w*|liab\w*|guilty|culprit|penalt\w*)\b/i;
/** Law wording in any shape. A false alarm only swaps in a written line, so this errs towards blocking. */
const soundsLegal = (text: string) =>
  lawTermsNotInCard(text, '').length > 0 || /\bAct\b/.test(text) || /\b(regulat\w*|guidelines?|statut\w*|sebi|rbi|cert-?in|dpdp|meity|irdai|circular)\b/i.test(text);
/** Saying or asking who is to blame needs no law word. "Choose who is accountable" is game help, so it passes in replies. */
const BLAMING = /\b(responsib\w*|blam\w*|at fault|did it)\b/i;
const VERDICT = /(?<!\bwho )\b(is|are|was|were) accountable\b/i;
const mentions = (text: string, phrase: string) => text.toLowerCase().includes(phrase.toLowerCase());

/** A question that names someone or asks about law or guilt never reaches the model: "yes" would answer it. */
export function questionBlocked(q: string): boolean {
  const named = [...RULES.flatMap((r) => [r.short, r.id]), ...CASES.flatMap((c) => c.facts.map((f) => f.title))].some((p) => mentions(q, p));
  return named || namesSomeone(q) || JUDGING.test(q) || BLAMING.test(q) || soundsLegal(q);
}

export function replyBlocked(line: string): boolean {
  return !line.trim() || line.trim().split(/\s+/).length > MAX_WORDS || namesSomeone(line) || JUDGING.test(line) || BLAMING.test(line) || VERDICT.test(line) || soundsLegal(line) || affirmsPremise(line) || lineProblems(line, CASES, RULES).length > 0;
}

export interface GuideReply { text: string; ref: SpeechRef; ai: boolean }
// What was typed chose the line, so it is only ever read by an on-device voice.
const written = (text: string): GuideReply => ({ text, ref: { kind: 'generated', text }, ai: false });

export function guideFallback(question: string, snapshot: CaseSnapshot | null, screen: GuideScreen): GuideReply {
  const q = question.toLowerCase();
  const next = snapshot ? NEXT_LINES[whatNow(snapshot)] : SCREEN_LINES[screen];
  const match: [RegExp, string][] = [
    [/\bhints?\b/, HOW_TO_PLAY.hint],
    [/\bscreen\b|\bthis page\b|\bwhere am\b/, SCREEN_LINES[screen]],
    [/\bnext\b|\bstuck\b|\bwhat now\b|\bwhat do i do\b|\bstart\b|\bbegin\b/, next],
    [/\bscore|\bpoints?\b|\baccus/, HOW_TO_PLAY.accuse],
    [/\bpin|\bevidence\b|\bcards?\b/, HOW_TO_PLAY.pin],
    [/\bask\b|\bquestion|\bwitness/, HOW_TO_PLAY.ask],
    [/\breview|\bresults?\b/, HOW_TO_PLAY.results],
  ];
  return written(match.find(([re]) => re.test(q))?.[1] ?? HOW_TO_PLAY.only);
}

export class NanoGuide {
  private base: Promise<NanoSession> | null = null;
  private ctrl: AbortController | null = null;
  constructor(private screen: GuideScreen) {}

  private session(): Promise<NanoSession> {
    return (this.base ??= createSession(guideSystemPrompt(this.screen)).catch((e) => { this.base = null; throw e; }));
  }

  /** Starts the model before the first question: its first start can take longer than one question is given. */
  warm(): void { void this.session().catch(() => undefined); } // a failure is retried by ask()

  /** Always resolves with something to show: the model's reply if it passes every check, else a written line. */
  async ask(question: string, snapshot: CaseSnapshot | null): Promise<GuideReply> {
    if (questionBlocked(question)) return written(HOW_TO_PLAY.only);
    this.cancel();
    const ctrl = (this.ctrl = new AbortController());
    let timer: ReturnType<typeof setTimeout> | undefined;
    const gaveUp = new Promise<never>((_, reject) => {
      timer = setTimeout(() => ctrl.abort(), ASK_TIMEOUT_MS);
      ctrl.signal.addEventListener('abort', () => reject(new Error('stopped')));
    });
    try {
      const line = await Promise.race([this.turn(question, snapshot, ctrl.signal), gaveUp]);
      return line === null ? guideFallback(question, snapshot, this.screen) : { text: line, ref: { kind: 'generated', text: line }, ai: true };
    } catch {
      return guideFallback(question, snapshot, this.screen);
    } finally {
      clearTimeout(timer);
    }
  }

  /** The reply, or null if it must be replaced. Each turn uses a clone, as witnesses do (see NanoWitness.ask). */
  private async turn(question: string, snapshot: CaseSnapshot | null, signal: AbortSignal): Promise<string | null> {
    const base = await this.session();
    const turn = base.clone ? await base.clone() : base;
    try {
      const input = [snapshot ? PROGRESS[whatNow(snapshot)] : '', `The player asks: ${JSON.stringify(question)}`].filter(Boolean).join('\n');
      const j = JSON.parse(await turn.prompt(input, { responseConstraint: guideSchema(), signal })) as { line?: string; topic?: string };
      const line = String(j.line ?? '').trim();
      return j.topic === 'other' || replyBlocked(line) ? null : line;
    } finally {
      if (turn !== base) turn.destroy();
    }
  }

  cancel(): void { this.ctrl?.abort(); this.ctrl = null; }
  destroy(): void {
    this.cancel();
    void this.base?.then((s) => s.destroy(), () => undefined);
    this.base = null;
  }
}
