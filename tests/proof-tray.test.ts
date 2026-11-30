import { describe, expect, it } from 'vitest';
import { proofTrayText } from '../src/ui/dom';

describe('proof tray label', () => {
  it('tells a player with nothing pinned what to do', () => {
    expect(proofTrayText(0)).toBe('Proof: pin the cards that show the breach');
  });
  it('counts the pinned cards', () => {
    expect(proofTrayText(1)).toBe('Proof: 1 card pinned');
    expect(proofTrayText(4)).toBe('Proof: 4 cards pinned');
  });
});
