import type { Case, Witness } from '../engine/types';
import { allowedNumbers, factById, factsForTurn, inventsNumbers, scriptedAnswer } from '../engine/engine';
import { NanoWitness, nanoAvailability, type Availability } from './nano';

export interface Reply { line: string; reveals: string[]; source: 'nano' | 'script'; ms: number; fellBack?: string; mood?: string }

/**
 * One voice per witness. Uses Gemini Nano when it is available, the written script otherwise.
 * Every Nano reply passes through the same checks; a failed check falls back to the scripted answer.
 */
export class WitnessVoice {
  private nano: NanoWitness | null = null;
  constructor(private c: Case, private w: Witness) {}

  async ask(question: string, chip?: { a: string; reveals: string[] }, useNano = true): Promise<Reply> {
    const t0 = performance.now();
    const scripted = chip ?? scriptedAnswer(this.c, this.w, question);
    if (useNano && (await nanoAvailability()) === 'available') {
      try {
        if (this.warming) await this.warming;
        this.nano ??= await NanoWitness.create(this.c, this.w);
        const r = await this.nano.ask(question, chip?.a);
        const tooLong = r.line.split(/\s+/).length > 80;
        const invented = inventsNumbers(r.line, allowedNumbers(this.c, this.w));
        if (!tooLong && !invented && r.line.trim()) {
          // A chip's facts are always unlocked; free questions unlock only facts the model proposed AND the question touches.
          const reveals = chip ? factsForTurn(this.c, this.w, question, [], chip.reveals) : factsForTurn(this.c, this.w, question, r.factIds);
          return { line: r.line, reveals, source: 'nano', ms: performance.now() - t0, mood: r.mood };
        }
        return { ...this.fallback(question, scripted, chip), ms: performance.now() - t0, fellBack: tooLong ? 'too long' : invented ? 'invented a number' : 'empty' };
      } catch (e) {
        return { ...this.fallback(question, scripted, chip), ms: performance.now() - t0, fellBack: String((e as Error)?.message ?? e).slice(0, 80) };
      }
    }
    return { ...this.fallback(question, scripted, chip), ms: performance.now() - t0 };
  }

  private fallback(question: string, s: { a: string; reveals: string[] }, chip?: { a: string; reveals: string[] }) {
    const reveals = chip ? factsForTurn(this.c, this.w, question, [], chip.reveals) : s.reveals.filter((id) => this.w.facts.includes(id) && factById(this.c, id));
    return { line: s.a, reveals, source: 'script' as const };
  }

  /** Prefill the witness's base session in the background so the first question is faster. */
  warm(): void {
    if (this.nano || this.warming) return;
    this.warming = nanoAvailability().then(async (a) => { if (a === 'available') this.nano ??= await NanoWitness.create(this.c, this.w); }).catch(() => undefined);
  }
  private warming: Promise<void> | null = null;

  destroy() { this.nano?.destroy(); this.nano = null; }
}

export type { Availability };
