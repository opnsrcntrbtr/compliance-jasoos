// Original procedural art: witness portraits, the city map and evidence paper. Pure SVG, drawn in code.
import type { Case } from '../engine/types';
import type { Progress } from '../store';

const NS = 'http://www.w3.org/2000/svg';
type SAttrs = Record<string, string | number | undefined>;

export function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: SAttrs = {}, ...kids: (SVGElement | string | null)[]): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) el.setAttribute(k, String(v));
  for (const k of kids) if (k !== null) el.append(typeof k === 'string' ? document.createTextNode(k) : k);
  return el;
}

/** Small stable hash so each witness always gets the same look. */
function seed(id: string): number {
  let x = 2166136261;
  for (const ch of id) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); }
  return x >>> 0;
}

export type Mood = 'calm' | 'helpful' | 'defensive' | 'annoyed' | 'nervous';
const MOOD_CLASS: Record<string, string> = { calm: 'calm', helpful: 'calm', defensive: 'guarded', annoyed: 'guarded', nervous: 'rattled' };

/**
 * An abstract noir portrait: a silhouette under a desk lamp, with a mood glow.
 * Shapes only, no faces of real people; the variant is seeded from the witness id.
 */
export function portrait(id: string, mood: string = 'calm', size = 64): SVGSVGElement {
  const n = seed(id);
  const v = (k: number, m: number) => Math.floor(n / k) % m;
  const head = v(1, 3), top = v(3, 5), collar = v(15, 3), lamp = v(45, 2);
  const gid = `g${n.toString(36)}`;
  const tops = [
    s('path', { d: 'M18 25 Q32 8 46 25 L46 21 Q32 4 18 21 Z', class: 'p-ink' }), // short hair
    s('g', {}, s('ellipse', { cx: 32, cy: 19, rx: 19, ry: 3.2, class: 'p-ink' }), s('path', { d: 'M22 19 Q22 7 32 7 Q42 7 42 19 Z', class: 'p-ink' })), // brimmed hat
    s('g', {}, s('circle', { cx: 32, cy: 9, r: 5, class: 'p-ink' }), s('path', { d: 'M19 26 Q32 8 45 26 Q32 14 19 26 Z', class: 'p-ink' })), // bun
    s('path', { d: 'M17 30 Q16 10 32 10 Q48 10 47 30 L44 30 Q44 16 32 16 Q20 16 20 30 Z', class: 'p-ink' }), // long hair
    s('rect', { x: 23, y: 22, width: 18, height: 3, rx: 1.5, class: 'p-glint' }), // glasses glint
  ];
  const heads = [s('ellipse', { cx: 32, cy: 27, rx: 11, ry: 13, class: 'p-ink' }), s('ellipse', { cx: 32, cy: 28, rx: 12.5, ry: 12, class: 'p-ink' }), s('rect', { x: 21, y: 15, width: 22, height: 25, rx: 10, class: 'p-ink' })];
  const collars = [
    s('path', { d: 'M28 42 L32 50 L36 42', class: 'p-collar' }),
    s('path', { d: 'M27 42 L32 47 L37 42 M32 47 L32 60', class: 'p-collar' }),
    s('path', { d: 'M24 44 Q32 52 40 44', class: 'p-collar' }),
  ];
  const svg = s('svg', { viewBox: '0 0 64 64', width: size, height: size, class: `portrait mood-${MOOD_CLASS[mood] ?? 'calm'}`, role: 'img', 'aria-label': `Portrait, mood: ${mood}` },
    s('defs', {},
      s('radialGradient', { id: gid, cx: lamp ? '75%' : '25%', cy: '10%', r: '90%' },
        s('stop', { offset: '0%', class: 'p-lamp-hi' }), s('stop', { offset: '55%', class: 'p-lamp-mid' }), s('stop', { offset: '100%', class: 'p-lamp-lo' }))),
    s('circle', { cx: 32, cy: 32, r: 31, fill: `url(#${gid})`, class: 'p-bg' }),
    s('path', { d: 'M8 64 Q10 44 32 42 Q54 44 56 64 Z', class: 'p-ink' }),
    heads[head],
    tops[top],
    collars[collar],
    s('path', { d: lamp ? 'M43 18 Q46 28 41 38' : 'M21 18 Q18 28 23 38', class: 'p-rim' }),
    s('circle', { cx: 32, cy: 32, r: 30.5, class: 'p-ring' }),
  );
  return svg;
}

export function setMood(el: Element | null, mood: string): void {
  if (!el) return;
  el.setAttribute('class', `portrait mood-${MOOD_CLASS[mood] ?? 'calm'}`);
  el.setAttribute('aria-label', `Portrait, mood: ${mood}`);
}

/** Paper style for an evidence card, from what the exhibit is. */
export function paperFor(title: string): string {
  const t = title.toLowerCase();
  if (/transcript|chat|reply|bot/.test(t)) return 'paper-chat';
  if (/log|ticket|alert|order|setting|registration/.test(t)) return 'paper-tape';
  if (/memo|note|contract|page|letter|minutes|policy|script/.test(t)) return 'paper-memo';
  return 'paper-card';
}

/** A drawn wax seal for a badge: scalloped and filled when earned, a plain dashed ring when still locked. */
export function badgeSeal(earned: boolean): SVGSVGElement {
  const scallop = Array.from({ length: 32 }, (_, i) => {
    const r = i % 2 ? 16.5 : 19, a = (i / 32) * Math.PI * 2;
    return `${(20 + r * Math.cos(a)).toFixed(1)},${(20 + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  const star = 'M20 11 L22.4 16.8 L28.6 17.2 L23.8 21.2 L25.3 27.3 L20 24 L14.7 27.3 L16.2 21.2 L11.4 17.2 L17.6 16.8 Z';
  return s('svg', { viewBox: '0 0 40 40', class: `badge-seal ${earned ? 'on' : 'off'}`, 'aria-hidden': 'true', focusable: 'false' },
    ...(earned
      ? [s('polygon', { points: scallop, class: 'seal-wax' }), s('circle', { cx: 20, cy: 20, r: 13, class: 'seal-ring' }), s('path', { d: star, class: 'seal-mark' })]
      : [s('circle', { cx: 20, cy: 20, r: 17, class: 'seal-ring' }), s('path', { d: star, class: 'seal-mark' })]));
}

/** The guide: a small monsoon bird holding a magnifying glass. Original flat art; decorative. */
export function mascot(pose: 'idle' | 'talk' = 'idle', size = 40): SVGSVGElement {
  return s('svg', { viewBox: '0 0 48 48', width: size, height: size, class: `mascot ${pose}`, 'aria-hidden': 'true', focusable: 'false' },
    s('path', { d: 'M9 33 L2 38 L11 39 Z', class: 'm-wing' }), // tail
    s('ellipse', { cx: 22, cy: 29, rx: 15, ry: 14, class: 'm-body' }),
    s('ellipse', { cx: 25, cy: 34, rx: 9, ry: 8, class: 'm-belly' }),
    s('path', { d: 'M20 16 Q19 7 27 5 Q25 10 28 16 Z', class: 'm-body' }), // crest, bent by the rain
    s('path', { d: 'M10 27 Q15 24 20 30 Q15 37 9 33 Z', class: 'm-wing' }),
    s('circle', { cx: 28, cy: 23, r: 4.2, class: 'm-eye' }),
    s('circle', { cx: 29, cy: 23.4, r: 2, class: 'm-pupil' }),
    s('path', { d: pose === 'talk' ? 'M34 24 L42 22 L35 27 Z M35 28 L41 31 L33 30 Z' : 'M34 24 L43 27 L33 30 Z', class: 'm-beak' }),
    s('circle', { cx: 36, cy: 38, r: 6, class: 'm-glass' }),
    s('path', { d: 'M40.5 42.5 L46 47', class: 'm-handle' }),
    s('path', { d: 'M17 43 L17 47 M25 43 L25 47', class: 'm-leg' }));
}

// ---------- the city map ----------
// Coined districts of a fictional harbour city, named like old bazaars and bunders
// (kagaz: paper, laltain: lantern, namak: salt, taamba: copper, siyahi: ink, lehar: wave, peetal: brass, kinara: shore). Positions are in a 800 x 440 viewBox.
const SPOTS: Record<number, { x: number; y: number; district: string }> = {
  1: { x: 150, y: 120, district: 'Kagaz Bunder' },
  2: { x: 330, y: 85, district: 'Laltain Bazaar' },
  3: { x: 520, y: 130, district: 'Namak Galli' },
  4: { x: 680, y: 210, district: 'Taamba Pahadi' },
  5: { x: 250, y: 300, district: 'Siyahi Bund' },
  6: { x: 470, y: 330, district: 'Lehar Colony' },
  7: { x: 640, y: 370, district: 'Peetal Chowk' },
};
const LOCKED = { x: 95, y: 370, district: 'Kinara Ward', label: 'Insurance cases: in review' };

export function cityMap(cases: Case[], progress: Progress, open: (id: string) => void, featured?: string): SVGSVGElement {
  const svg = s('svg', { viewBox: '0 0 800 440', class: 'city', role: 'group', 'aria-label': 'City map of case files' });
  svg.append(
    s('rect', { x: 0, y: 0, width: 800, height: 440, class: 'c-night' }),
    s('path', { d: 'M0 230 C 140 200, 230 260, 380 235 S 620 180, 800 260 L800 290 C 620 215, 520 270, 380 268 S 140 235, 0 262 Z', class: 'c-river' }),
    s('path', { d: 'M40 0 L120 440 M300 0 L360 440 M560 0 L520 440 M0 60 L800 40 M0 400 L800 420', class: 'c-road' }),
    s('path', { d: 'M0 180 Q 400 150 800 170', class: 'c-road thin' }),
  );
  // Skyline blocks, seeded so the city looks the same every visit.
  for (let i = 0; i < 46; i++) {
    const n = seed(`b${i}`);
    const x = (n % 760) + 10, y = ((n >>> 8) % 380) + 20, w = 14 + ((n >>> 4) % 26), hgt = 10 + ((n >>> 12) % 24);
    svg.append(s('rect', { x, y, width: w, height: hgt, rx: 2, class: 'c-block' }));
  }
  const lock = s('g', { class: 'c-spot locked', transform: `translate(${LOCKED.x} ${LOCKED.y})` },
    s('rect', { x: -34, y: -26, width: 68, height: 44, rx: 4, class: 'c-bldg' }),
    s('text', { x: 0, y: 34, class: 'c-label' }, LOCKED.district),
    s('text', { x: 0, y: 48, class: 'c-sub' }, LOCKED.label));
  svg.append(lock);

  for (const c of cases) {
    const sp = SPOTS[c.number];
    if (!sp) continue;
    const p = progress[c.id];
    const state = p?.solved ? 'solved' : p ? 'closed' : 'open';
    const windows: SVGElement[] = [];
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
      const lit = state === 'open' ? (seed(`${c.id}${r}${k}`) % 3 !== 0) : state === 'solved' ? false : (r + k) % 3 === 0;
      windows.push(s('rect', { x: -26 + k * 14, y: -30 + r * 13, width: 8, height: 7, class: lit ? 'c-win lit' : 'c-win' }));
    }
    const g = s('g', { class: `c-spot ${state}`, transform: `translate(${sp.x} ${sp.y})`, tabindex: 0, role: 'button', 'aria-label': `Case ${c.number}: ${c.title}, ${sp.district}.${c.id === featured ? ' Case of the week.' : ''} ${state === 'solved' ? `Solved, ${p!.score} points` : state === 'closed' ? 'Closed unsolved' : 'Open'}` },
      s('rect', { x: -34, y: -38, width: 68, height: 48, rx: 4, class: 'c-bldg' }),
      ...windows,
      s('circle', { cx: 30, cy: -38, r: 11, class: 'c-badge' }),
      s('text', { x: 30, y: -34, class: 'c-num' }, String(c.number)),
      state === 'solved' ? s('text', { x: 0, y: -8, class: 'c-stamp', transform: 'rotate(-12)' }, 'SOLVED') : null,
      c.id === featured ? s('g', { class: 'c-cow' }, s('rect', { x: -40, y: -64, width: 80, height: 20, rx: 10 }), s('text', { x: 0, y: -50 }, '★ THIS WEEK')) : null,
      s('text', { x: 0, y: 28, class: 'c-label' }, c.title.replace(/^The /, '')),
      s('text', { x: 0, y: 42, class: 'c-sub' }, sp.district),
    );
    g.addEventListener('click', () => open(c.id));
    g.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') { e.preventDefault(); open(c.id); } });
    svg.append(g);
  }
  return svg;
}
