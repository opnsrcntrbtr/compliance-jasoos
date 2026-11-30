// Thin adapter over Chrome's built-in Prompt API (LanguageModel), running Gemini Nano on the device.
// Docs: https://developer.chrome.com/docs/ai/prompt-api
import type { Case, Witness } from '../engine/types';
import { factById } from '../engine/engine';

export type Availability = 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unsupported' | 'checking';

interface LMSession {
  prompt(input: string, opts?: { responseConstraint?: object; signal?: AbortSignal }): Promise<string>;
  destroy(): void;
}
interface LMStatic {
  availability(opts?: object): Promise<Exclude<Availability, 'unsupported' | 'checking'>>;
  create(opts?: object): Promise<LMSession>;
}
const LM = (): LMStatic | undefined => (globalThis as unknown as { LanguageModel?: LMStatic }).LanguageModel;

const LANG = { expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] };

let cached: { at: number; value: Availability } | null = null;
let pending: Promise<Availability> | null = null;

/** Screens wait this long for the browser, then draw with written answers. */
export const AVAILABILITY_WAIT_MS = 2000;

async function check(): Promise<Availability> {
  const lm = LM();
  let value: Availability = 'unsupported';
  if (lm) {
    try { value = await lm.availability(LANG); } catch { try { value = await lm.availability(); } catch { value = 'unavailable'; } }
  }
  cached = { at: performance.now(), value };
  return value;
}

/** The browser's last answer, or null if it has not given one. Screens draw with this and never wait to appear. */
export function knownAvailability(): Availability | null {
  return LM() ? (cached?.value ?? null) : 'unsupported';
}

/**
 * Whether the on-device model can be used. availability() can stay pending for a long time, so this
 * gives up waiting after AVAILABILITY_WAIT_MS. Giving up is not cached: the check keeps running, and
 * its answer is used by the next call. Until any answer has arrived, the result is 'checking'.
 */
export async function nanoAvailability(force = false): Promise<Availability> {
  if (!force && cached && performance.now() - cached.at < 5000) return cached.value;
  pending ??= check().finally(() => { pending = null; });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const gaveUp = new Promise<Availability>((resolve) => { timer = setTimeout(() => resolve(cached?.value ?? 'checking'), AVAILABILITY_WAIT_MS); });
  try { return await Promise.race([pending, gaveUp]); } finally { clearTimeout(timer); }
}

/** Must be called from a user gesture (click) when availability is 'downloadable' or 'downloading'. */
export async function downloadNano(onProgress: (fraction: number) => void): Promise<boolean> {
  const lm = LM();
  if (!lm) return false;
  const s = await lm.create({
    ...LANG,
    monitor(m: EventTarget) { m.addEventListener('downloadprogress', (e) => onProgress((e as unknown as { loaded: number }).loaded)); },
  });
  s.destroy();
  cached = null;
  return (await nanoAvailability(true)) === 'available';
}

export function systemPrompt(c: Case, w: Witness): string {
  const facts = w.facts.map((id) => `- ${id}: ${factById(c, id)?.text ?? ''}`).join('\n');
  return [
    `You are ${w.name}, ${w.role}, being questioned by a junior AI product manager investigating "${c.title}" at ${c.firm} on ${c.date}.`,
    `Stay in character. How you talk: ${w.persona}`,
    `What you know (the only facts you may state):\n${w.knows}`,
    `What you are reluctant to say until asked directly: ${w.hides}`,
    `Facts you can reveal, by id:\n${facts}`,
    'Rules for every answer:',
    '- Answer in 1 to 3 short sentences of spoken dialogue, as yourself, in the first person (I, we, my team).',
    '- Use only the facts above. If you do not know, say so in character. Never invent names, numbers, dates, laws, regulations or penalties.',
    '- Never name or explain any law or regulation; that is the detective\'s job.',
    '- In "reveals", list only the ids of facts your answer actually states.',
  ].join('\n');
}

export function replySchema(w: Witness): object {
  return {
    type: 'object',
    properties: {
      line: { type: 'string' },
      reveals: { type: 'array', items: { type: 'string', enum: w.facts.length ? w.facts : ['none'] } },
      mood: { type: 'string', enum: ['calm', 'defensive', 'nervous', 'helpful', 'annoyed'] },
    },
    required: ['line', 'reveals', 'mood'],
    additionalProperties: false,
  };
}

export type NanoSession = LMSession & { clone?: () => Promise<LMSession> };

/** A session with its system prompt in place. Older builds reject the language options, so they are retried without. */
export async function createSession(system: string): Promise<NanoSession> {
  const lm = LM();
  if (!lm) throw new Error('Prompt API not available');
  const initialPrompts = [{ role: 'system', content: system }];
  try { return await lm.create({ ...LANG, initialPrompts }); } catch { return await lm.create({ initialPrompts }); }
}

export class NanoWitness {
  private history: { q: string; a: string }[] = [];
  private constructor(private base: LMSession & { clone?: () => Promise<LMSession> }, private schema: object) {}

  /** Creates the witness's base session (system prompt prefilled). Cheap to call early, e.g. when a witness tab opens. */
  static async create(c: Case, w: Witness): Promise<NanoWitness> {
    return new NanoWitness(await createSession(systemPrompt(c, w)), replySchema(w));
  }

  /**
   * Each turn runs on a fresh clone of the base session. In Chrome 157-158, a second constrained prompt on the
   * same session failed with kErrorUnknown and left the session unusable; clones avoid that. The last two
   * exchanges are passed as text so the witness still remembers the conversation.
   */
  async ask(question: string, guide?: string): Promise<{ line: string; factIds: string[]; mood: string }> {
    const recent = this.history.slice(-2).map((h) => `Earlier the detective asked: "${h.q}" You answered: "${h.a}"`).join('\n');
    const input = [recent, `The detective asks: "${question}"`, guide ? `Say this in your own words, in character, without adding facts: ${guide}` : ''].filter(Boolean).join('\n');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 30000);
    const turn = this.base.clone ? await this.base.clone() : this.base;
    try {
      const raw = await turn.prompt(input, { responseConstraint: this.schema, signal: ctrl.signal });
      const j = JSON.parse(raw) as { line?: string; reveals?: string[]; mood?: string };
      const line = String(j.line ?? '');
      this.history.push({ q: question, a: line });
      return { line, factIds: Array.isArray(j.reveals) ? j.reveals : [], mood: String(j.mood ?? 'calm') };
    } finally {
      clearTimeout(timer);
      if (turn !== this.base) turn.destroy();
    }
  }

  destroy() { this.base.destroy(); }
}
