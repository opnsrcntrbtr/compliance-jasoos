import { describe, expect, it } from 'vitest';
import { CASES } from '../src/content';
import { compareProof } from '../src/engine/feedback';

describe('debrief comparison', () => {
  const c = CASES[0]; // proof: chat-log, no-guardrail, vendor-contract, no-review
  it('splits pins into key, extra and missed cards', () => {
    expect(compareProof(c, ['chat-log', 'launch-memo'])).toEqual({ key: ['chat-log'], extra: ['launch-memo'], missed: ['no-guardrail', 'vendor-contract', 'no-review'] });
  });
  it('handles no pins', () => {
    expect(compareProof(c, [])).toEqual({ key: [], extra: [], missed: c.solution.proof });
  });
});

describe('reflection options', () => {
  it.each(CASES.map((c) => [c.id, c] as const))('%s offers three changes, some that fit and some that do not', (_id, c) => {
    const options = c.debrief.reflect;
    expect(options).toHaveLength(3);
    expect(options.some((o) => o.fits)).toBe(true);
    expect(options.some((o) => !o.fits)).toBe(true);
    for (const o of options) { expect(o.text).toBeTruthy(); expect(o.note).toBeTruthy(); }
  });
  it('does not put the fitting option in the same place every time', () => {
    expect(new Set(CASES.map((c) => c.debrief.reflect.findIndex((o) => o.fits))).size).toBe(3);
  });
});
