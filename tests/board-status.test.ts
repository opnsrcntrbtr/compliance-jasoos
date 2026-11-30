import { describe, expect, it } from 'vitest';
import { boardStatusText } from '../src/ui/dom';

describe('evidence board status line', () => {
  it('says how much has been found and what to do next', () => {
    expect(boardStatusText(2, 6)).toBe('Evidence found: 2 of 6. Question the witnesses to turn up more.');
  });
  it('says when there is nothing left to find', () => {
    expect(boardStatusText(6, 6)).toBe('All 6 pieces of evidence found. Pin the ones that show the breach.');
  });
});
