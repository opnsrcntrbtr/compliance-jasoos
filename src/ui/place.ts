// Where the tour card goes: beside the thing it points at, so it does not cover it.
export interface Box { top: number; left: number; width: number; height: number }
interface Size { width: number; height: number }

const GAP = 14, EDGE = 12;

export function placeCard(target: Box, card: Size, view: Size): { top: number; left: number } {
  const maxLeft = Math.max(EDGE, view.width - card.width - EDGE);
  const maxTop = Math.max(EDGE, view.height - card.height - EDGE);
  const left = Math.min(Math.max(EDGE, target.left), maxLeft);
  const top = Math.min(Math.max(EDGE, target.top), maxTop);
  // Below, above, right, left: the first side with room for the whole card.
  const below = target.top + target.height + GAP;
  const fits = (y: number) => y >= EDGE && y <= maxTop;
  if (fits(below)) return { top: below, left };
  const above = target.top - GAP - card.height;
  if (fits(above)) return { top: above, left };
  const right = target.left + target.width + GAP;
  if (right <= maxLeft) return { top, left: right };
  const before = target.left - GAP - card.width;
  if (before >= EDGE) return { top, left: before };
  // No side has room (a phone, where the target fills the screen): sit at the bottom.
  return { top: maxTop, left };
}
