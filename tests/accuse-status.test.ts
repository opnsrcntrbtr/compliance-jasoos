import { describe, expect, it } from 'vitest';
import { accuseStatusText } from '../src/ui/dom';

describe('accusation status line', () => {
  it('lists everything still missing', () => {
    expect(accuseStatusText('', '', 0)).toBe('To accuse: name who is accountable, pick a rule and pin a card.');
  });
  it('lists only what is left', () => {
    expect(accuseStatusText('fund', '', 2)).toBe('To accuse: pick a rule.');
    expect(accuseStatusText('', 'r1', 0)).toBe('To accuse: name who is accountable and pin a card.');
  });
  it('reports the proof when ready', () => {
    expect(accuseStatusText('fund', 'r1', 1)).toBe('Ready: 1 card pinned.');
    expect(accuseStatusText('fund', 'r1', 3)).toBe('Ready: 3 cards pinned.');
  });
});
