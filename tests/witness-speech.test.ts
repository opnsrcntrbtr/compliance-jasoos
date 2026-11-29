import { describe, expect, it } from 'vitest';
import { CASES } from '../src/content';
import { replyRef } from '../src/audio/witness';
import { resolveRef } from '../src/audio/speech';

const c = CASES[0];
const w = c.witnesses[0];

describe('how a witness reply may be spoken', () => {
  it('treats every AI reply as generated, even when its words match the script', () => {
    for (const line of [w.script[0].a, w.deflect, w.opener, 'something new']) {
      expect(replyRef(c.id, w, { line, source: 'nano' })).toEqual({ kind: 'generated', text: line });
    }
  });
  it('points a written answer at its authored line', () => {
    w.script.forEach((s, i) => expect(replyRef(c.id, w, { line: s.a, source: 'script' })).toEqual({ kind: 'witness', caseId: c.id, witnessId: w.id, line: i }));
    expect(replyRef(c.id, w, { line: w.deflect, source: 'script' })).toMatchObject({ line: 'deflect' });
  });
  it('keeps any other text on the device', () => {
    expect(replyRef(c.id, w, { line: 'not in the file', source: 'script' })).toEqual({ kind: 'generated', text: 'not in the file' });
  });
  it('resolves back to exactly the line shown, for every written answer in every case', () => {
    for (const k of CASES) for (const x of k.witnesses) for (const line of [...x.script.map((s) => s.a), x.deflect]) {
      expect(resolveRef(replyRef(k.id, x, { line, source: 'script' }))).toBe(line);
    }
  });
});
