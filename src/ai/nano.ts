// Thin adapter over Chrome's built-in Prompt API (LanguageModel), running Gemini Nano on the device.
// Docs: https://developer.chrome.com/docs/ai/prompt-api
import type { Case, Witness } from '../engine/types';
import { factById } from '../engine/engine';

export type Availability = 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unsupported';

interface LMSession {
  prompt(input: string, opts?: { responseConstraint?: object; signal?: AbortSignal }): Promise<string>;
  destroy(): void;
}
interface LMStatic {
  availability(opts?: object): Promise<Exclude<Availability, 'unsupported'>>;
  create(opts?: object): Promise<LMSession>;
}
const LM = (): LMStatic | undefined => (globalThis as unknown as { LanguageModel?: LMStatic }).LanguageModel;

const LANG = { expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] };

let cached: { at: number; value: Availability } | null = null;
export async function nanoAvailability(force = false): Promise<Availability> {
  if (!force && cached && performance.now() - cached.at < 5000) return cached.value;
  const lm = LM();
  let value: Availability = 'unsupported';
  if (lm) {
    try { value = await lm.availability(LANG); } catch { try { value = await lm.availability(); } catch { value = 'unavailable'; } }
  }
  cached = { at: performance.now(), value };
  return value;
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
    '- Answer in 1 to 3 short sentences, in the first person, as spoken dialogue.',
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

export class NanoWitness {
  private constructor(private session: LMSession, private schema: object) {}

  static async create(c: Case, w: Witness): Promise<NanoWitness> {
    const lm = LM();
    if (!lm) throw new Error('Prompt API not available');
    const initialPrompts = [{ role: 'system', content: systemPrompt(c, w) }];
    let session: LMSession;
    try { session = await lm.create({ ...LANG, initialPrompts }); } catch { session = await lm.create({ initialPrompts }); }
    return new NanoWitness(session, replySchema(w));
  }

  async ask(question: string, guide?: string): Promise<{ line: string; factIds: string[]; mood: string }> {
    const input = guide
      ? `The detective asks: "${question}"\nSay this in your own words, in character, without adding facts: ${guide}`
      : `The detective asks: "${question}"`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      const raw = await this.session.prompt(input, { responseConstraint: this.schema, signal: ctrl.signal });
      const j = JSON.parse(raw) as { line?: string; reveals?: string[]; mood?: string };
      return { line: String(j.line ?? ''), factIds: Array.isArray(j.reveals) ? j.reveals : [], mood: String(j.mood ?? 'calm') };
    } finally { clearTimeout(timer); }
  }

  destroy() { this.session.destroy(); }
}
