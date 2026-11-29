import { describe, expect, it } from 'vitest';
import { tabIndexForKey } from '../src/ui/dom';

describe('tab keyboard pattern', () => {
  it('moves with arrows and wraps', () => {
    expect(tabIndexForKey('ArrowRight', 0, 3)).toBe(1);
    expect(tabIndexForKey('ArrowRight', 2, 3)).toBe(0);
    expect(tabIndexForKey('ArrowLeft', 0, 3)).toBe(2);
  });
  it('jumps with Home and End', () => {
    expect(tabIndexForKey('Home', 2, 3)).toBe(0);
    expect(tabIndexForKey('End', 0, 3)).toBe(2);
  });
  it('ignores other keys', () => {
    expect(tabIndexForKey('Tab', 1, 3)).toBeNull();
  });
});
