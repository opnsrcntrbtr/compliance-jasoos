import type { Witness } from '../engine/types';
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
