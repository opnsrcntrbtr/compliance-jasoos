import { describe, expect, it } from 'vitest';
import { placeCard, type Box } from '../src/ui/place';

const view = { width: 1280, height: 800 };
const card = { width: 320, height: 220 };
const overlap = (t: Box, at: { top: number; left: number }) =>
  Math.max(0, Math.min(t.left + t.width, at.left + card.width) - Math.max(t.left, at.left)) *
  Math.max(0, Math.min(t.top + t.height, at.top + card.height) - Math.max(t.top, at.top));
const inside = (at: { top: number; left: number }, v = view) =>
  at.top >= 0 && at.left >= 0 && at.left + card.width <= v.width && at.top + card.height <= v.height;

describe('tour card placement', () => {
  it.each<[string, Box]>([
    ['a tall left panel', { top: 108, left: 0, width: 280, height: 650 }],
    ['a tall right panel', { top: 108, left: 920, width: 360, height: 650 }],
    ['the wide middle board', { top: 108, left: 280, width: 640, height: 650 }],
    ['a box in the header', { top: 20, left: 560, width: 450, height: 70 }],
    ['the bottom bar', { top: 706, left: 0, width: 1280, height: 94 }],
  ])('does not cover %s', (_name, target) => {
    const at = placeCard(target, card, view);
    expect(overlap(target, at)).toBe(0);
    expect(inside(at)).toBe(true);
  });
  it('stays on screen and covers as little as it can when there is no room beside the target', () => {
    const phone = { width: 360, height: 640 };
    const target = { top: 40, left: 0, width: 360, height: 560 };
    const at = placeCard(target, card, phone);
    expect(inside(at, phone)).toBe(true);
    expect(at.top).toBe(phone.height - card.height - 12);
  });
  it.each<[string, Box]>([
    ['starts below the window', { top: 1400, left: 0, width: 800, height: 400 }],
    ['has scrolled above the window', { top: -900, left: 0, width: 800, height: 400 }],
    ['runs past both edges', { top: -200, left: 0, width: 800, height: 1500 }],
  ])('stays on screen when the target %s', (_name, target) => {
    const tablet = { width: 800, height: 800 };
    expect(inside(placeCard(target, card, tablet), tablet)).toBe(true);
  });
});
