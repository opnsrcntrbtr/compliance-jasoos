import type { Witness } from '../engine/types';
import type { Availability } from '../ai/nano';
import type { SpeechRef } from './speech';

/** How a shown reply may be spoken. Only a written answer found in the case file counts as authored. */
export function replyRef(caseId: string, w: Witness, reply: { line: string; source: 'nano' | 'script' }): SpeechRef {
  if (reply.source === 'script') {
    const i = w.script.findIndex((s) => s.a === reply.line);
    if (i >= 0) return { kind: 'witness', caseId, witnessId: w.id, line: i };
    if (reply.line === w.deflect) return { kind: 'witness', caseId, witnessId: w.id, line: 'deflect' };
  }
  return { kind: 'generated', text: reply.line };
}

/**
 * What the case screen knows about the on-device AI. It is drawn before Chrome answers, so it starts `unsure`.
 * An interview counts as written only if the model is not live, the answer is in, and no question may have used it.
 */
export function interviewState({ wanted, known }: { wanted: boolean; known: Availability | null }) {
  let mayHaveUsedModel = false; // never goes back to false
  const state = {
    live: wanted && known === 'available',
    unsure: wanted && known === null,
    settle(a: Availability) { state.live = wanted && a === 'available'; state.unsure = false; },
    /** Call before each question. True if the question may try the model. */
    beforeQuestion(): boolean {
      const tries = state.live || state.unsure;
      mayHaveUsedModel ||= tries;
      return tries;
    },
    kind: (): 'ai' | 'written' => (state.live || state.unsure || mayHaveUsedModel ? 'ai' : 'written'),
  };
  return state;
}
