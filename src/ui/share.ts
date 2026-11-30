// LinkedIn share kit, drawn on this device (nothing is uploaded):
//  - a 6-slide "case file" PDF carousel (1080 x 1350), the format LinkedIn rewards most,
//  - a single portrait image (1080 x 1350) for quick posts,
//  - spoiler-free post text with no links (links cut reach), and a ready "first comment" holding the links.
import type { Case } from '../engine/types';
import type { Attempt } from '../engine/engine';
import { h, announce } from './dom';

export const CASE_STUDY = 'https://ainpm.in/work/compliance-jasoos/';
export const SITE = 'https://ainpm.in';
export const PLAY = 'https://play.ainpm.in';

export interface ShareInfo {
  c: Case; score: number; codename: string; rankTitle: string; boardRank?: number; badges: string[]; clean: boolean;
  attempts: Attempt[]; hints: number; asked: number; keyPinned: number; keyTotal: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Spoiler-free result line, Wordle-style: wrong accusations, the solve, hints, key cards, score. */
export function resultLine(s: ShareInfo): string {
  const tries = s.attempts.map((_, i) => (i === s.attempts.length - 1 ? '🟩' : '🟥')).join('');
  return `Case ${pad(s.c.number)} ${tries} · 📌 ${s.keyPinned}/${s.keyTotal} · 💡 ${s.hints} · ${s.score}/110`;
}

/** Hook first (LinkedIn shows about 150 characters before "see more"), short paragraphs, no links, 2 inline hashtags. */
export function postText(s: ShareInfo): string {
  const rank = s.boardRank ? ` and #${s.boardRank} on the leaderboard` : '';
  return [
    `An AI feature just broke a real Indian rule, and I had ${s.attempts.length === 1 ? 'one shot' : `${s.attempts.length} tries`} to name who was accountable.`,
    '',
    resultLine(s),
    '',
    `I scored ${s.score}/110${s.clean ? ' with a clean solve' : ''}${rank} in Compliance Jasoos, a free noir game for aspiring #AIProductManagement folks. Witnesses are voiced by an on-device AI, so they dodge, deflect and hold things back.`,
    '',
    `The takeaway that stuck with me: ${s.c.debrief.lesson}`,
    '',
    `No spoilers here. Can you beat ${s.score}? Swipe the case file, then try it yourself. Links in the first comment.`,
    '',
    '#ResponsibleAI',
  ].join('\n');
}

export function firstComment(): string {
  return [
    `Play free in your browser: ${PLAY}`,
    `How I built it (PM case study): ${CASE_STUDY}`,
    `More on AI-native product management: ${SITE}`,
  ].join('\n');
}

// ---------- drawing ----------
const C = { desk: '#14161a', raised: '#1d2026', line: '#2c3038', paper: '#e9e4da', quiet: '#a8a29e', manila: '#efe4cc', ink: '#1c1917', inkq: '#57534e', saffron: '#9a4d06', saffronB: '#f0a04b', teal: '#4fd1c0', tealInk: '#0b5a54' };
const SERIF = '"Source Serif 4", Georgia, serif', SANS = 'Inter, system-ui, sans-serif', MONO = '"JetBrains Mono", ui-monospace, monospace';
const W = 1080, H = 1350;

async function fonts(): Promise<void> {
  try { await Promise.all([`700 64px ${SERIF}`, `italic 500 40px ${SERIF}`, `600 24px ${SANS}`, `700 24px ${MONO}`].map((f) => document.fonts.load(f))); } catch { /* fallbacks are fine */ }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number, lines = 3): number {
  const words = text.split(/\s+/);
  let line = '', n = 0;
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > max && line) {
      if (n === lines - 1) { ctx.fillText(`${line}…`, x, y); return y + lh; }
      ctx.fillText(line, x, y); y += lh; n++; line = w;
    } else line = t;
  }
  if (line) { ctx.fillText(line, x, y); y += lh; }
  return y;
}

/** Largest font size (down to min) at which text fits in `lines` lines of width max. */
function fit(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, start: number, min: number, max: number, lines: number): number {
  for (let px = start; px >= min; px -= 2) {
    ctx.font = font(px);
    let n = 1, line = '';
    for (const w of text.split(/\s+/)) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > max && line) { n++; line = w; } else line = t; }
    if (n <= lines && text.split(/\s+/).every((w) => ctx.measureText(w).width <= max)) return px;
  }
  return min;
}

function frame(ctx: CanvasRenderingContext2D, s: ShareInfo, page: number, of: number): void {
  ctx.fillStyle = C.desk; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W * 0.82, -60, 40, W * 0.82, -60, 980);
  g.addColorStop(0, 'rgba(247,194,122,.50)'); g.addColorStop(0.45, 'rgba(107,74,42,.22)'); g.addColorStop(1, 'rgba(20,22,26,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.saffronB; ctx.font = `700 26px ${SANS}`; ctx.textAlign = 'left';
  ctx.fillText(`COMPLIANCE JASOOS · CASE ${pad(s.c.number)}`, 72, 96);
  ctx.textAlign = 'right'; ctx.fillStyle = C.quiet; ctx.font = `600 24px ${MONO}`;
  if (of > 1) ctx.fillText(`${page}/${of}`, W - 72, 96);
  ctx.font = `500 22px ${SANS}`; ctx.fillText('A game by Ian Pinto · ainpm.in', W - 72, H - 60);
  ctx.textAlign = 'left'; ctx.fillStyle = C.line; ctx.fillRect(72, H - 104, W - 144, 2);
  ctx.fillStyle = C.paper; ctx.font = `700 24px ${SANS}`; ctx.fillText('play.ainpm.in', 72, H - 60);
}

function manila(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, hh: number, tilt = -0.02): void {
  ctx.save(); ctx.translate(x + w / 2, y + hh / 2); ctx.rotate(tilt);
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
  ctx.fillStyle = C.manila; ctx.fillRect(-w / 2, -hh / 2, w, hh);
  ctx.restore();
}

function stamp(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color = C.teal): void {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12);
  ctx.font = `800 40px ${MONO}`;
  const w = ctx.measureText(text).width + 48;
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.strokeRect(-24, -52, w, 74);
  ctx.fillStyle = color; ctx.fillText(text, 0, 0);
  ctx.restore();
}

type Slide = (ctx: CanvasRenderingContext2D) => void;

function slides(s: ShareInfo): Slide[] {
  const title = s.c.title;
  return [
    // 1. Hook
    (ctx) => {
      ctx.fillStyle = C.paper;
      const px = fit(ctx, 'An AI feature broke a real Indian rule.', (p) => `700 ${p}px ${SERIF}`, 92, 60, W - 144, 3);
      ctx.font = `700 ${px}px ${SERIF}`;
      let y = wrap(ctx, 'An AI feature broke a real Indian rule.', 72, 330, W - 144, px * 1.12, 3);
      ctx.fillStyle = C.saffronB; ctx.font = `italic 600 ${Math.round(px * 0.62)}px ${SERIF}`;
      y = wrap(ctx, 'Who is accountable?', 72, y + 40, W - 144, px * 0.8, 2);
      manila(ctx, 72, y + 70, W - 144, 380, -0.015);
      ctx.fillStyle = C.ink; ctx.font = `700 26px ${MONO}`; ctx.fillText(`CASE FILE ${pad(s.c.number)}`, 120, y + 150);
      const tp = fit(ctx, title, (p) => `700 ${p}px ${SERIF}`, 66, 40, W - 240, 2);
      ctx.font = `700 ${tp}px ${SERIF}`; const y2 = wrap(ctx, title, 120, y + 225, W - 240, tp * 1.1, 2);
      ctx.fillStyle = C.inkq; ctx.font = `500 30px ${SANS}`; wrap(ctx, s.c.tagline, 120, y2 + 16, W - 240, 40, 2);
      ctx.fillStyle = C.quiet; ctx.font = `600 28px ${SANS}`; ctx.fillText('Swipe to open the file  →', 72, H - 170);
    },
    // 2. Scenario (the brief only; no answers)
    (ctx) => {
      ctx.fillStyle = C.saffronB; ctx.font = `700 30px ${SANS}`; ctx.fillText('THE SITUATION', 72, 220);
      ctx.fillStyle = C.paper; ctx.font = `500 44px ${SERIF}`;
      let y = 300;
      for (const p of s.c.brief) y = wrap(ctx, p, 72, y, W - 144, 60, 6) + 30;
      ctx.fillStyle = C.quiet; ctx.font = `italic 500 32px ${SERIF}`; wrap(ctx, `${s.c.firm} · ${s.c.date}`, 72, Math.min(y + 30, H - 200), W - 144, 42, 2);
    },
    // 3. How you investigate
    (ctx) => {
      ctx.fillStyle = C.saffronB; ctx.font = `700 30px ${SANS}`; ctx.fillText('HOW YOU CRACK IT', 72, 220);
      const steps = [
        ['Question the witnesses', 'Voiced by an AI model running on your own computer. They dodge, deflect and hold back.'],
        ['Pin the evidence', 'Only the cards that prove the breach. Tight proof earns a bonus.'],
        ['Name who and which rule', 'Real SEBI, RBI, CERT-In and DPDP rules, linked to the source. Wrong guesses cost 25.'],
      ];
      let y = 320;
      steps.forEach(([t, d], i) => {
        ctx.fillStyle = C.saffronB; ctx.beginPath(); ctx.arc(110, y - 14, 38, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.desk; ctx.font = `800 40px ${SERIF}`; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), 110, y);
        ctx.textAlign = 'left'; ctx.fillStyle = C.paper; ctx.font = `700 44px ${SERIF}`; ctx.fillText(t, 176, y);
        ctx.fillStyle = C.quiet; ctx.font = `500 32px ${SANS}`; y = wrap(ctx, d, 176, y + 52, W - 250, 44, 3) + 70;
      });
    },
    // 4. Verdict
    (ctx) => {
      ctx.fillStyle = C.saffronB; ctx.font = `700 30px ${SANS}`; ctx.fillText('MY VERDICT', 72, 220);
      manila(ctx, 72, 270, W - 144, 640, 0.012);
      ctx.fillStyle = C.ink; ctx.font = `700 28px ${MONO}`; ctx.fillText('CASE SCORE', 130, 350);
      ctx.fillStyle = C.saffron; ctx.font = `700 230px ${SERIF}`; ctx.fillText(String(s.score), 120, 560);
      ctx.fillStyle = C.inkq; ctx.font = `600 34px ${SANS}`; ctx.fillText(`of 110 · ${s.rankTitle}`, 130, 620);
      if (s.boardRank) { ctx.fillStyle = C.tealInk; ctx.font = `700 38px ${SANS}`; ctx.fillText(`#${s.boardRank} on the leaderboard`, 130, 680); }
      ctx.fillStyle = C.ink; ctx.font = `600 34px ${SANS}`; ctx.fillText(resultLine(s).replace(/^Case \d+ /, ''), 130, 760);
      ctx.fillStyle = C.ink; ctx.font = `600 30px ${MONO}`; ctx.fillText(s.codename, 130, 840);
      if (s.badges.length) { ctx.fillStyle = C.inkq; ctx.font = `600 24px ${SANS}`; wrap(ctx, s.badges.join(' · '), 130, 878, W - 300, 30, 1); }
      stamp(ctx, s.clean ? 'CLEAN SOLVE' : 'BREACH CONFIRMED', 520, 1030);
      ctx.fillStyle = C.quiet; ctx.font = `500 26px ${SANS}`; ctx.fillText('🟥 wrong accusation   🟩 solved   📌 key cards   💡 hints', 72, 1150);
    },
    // 5. Lesson
    (ctx) => {
      ctx.fillStyle = C.saffronB; ctx.font = `700 30px ${SANS}`; ctx.fillText('THE PM LESSON', 72, 220);
      ctx.fillStyle = C.saffronB; ctx.font = `700 220px ${SERIF}`; ctx.fillText('“', 60, 430);
      ctx.fillStyle = C.paper;
      const px = fit(ctx, s.c.debrief.lesson, (p) => `italic 600 ${p}px ${SERIF}`, 72, 44, W - 160, 6);
      ctx.font = `italic 600 ${px}px ${SERIF}`;
      const y = wrap(ctx, s.c.debrief.lesson, 80, 470, W - 160, px * 1.25, 6);
      ctx.fillStyle = C.quiet; ctx.font = `500 30px ${SANS}`;
      wrap(ctx, 'Every case is fiction built on a real rule, with the official source one click away. For learning, not legal advice.', 80, Math.min(y + 60, H - 240), W - 160, 42, 3);
    },
    // 6. Challenge + links
    (ctx) => {
      ctx.fillStyle = C.paper; ctx.font = `700 96px ${SERIF}`; ctx.fillText(`Can you beat ${s.score}?`, 72, 330);
      ctx.fillStyle = C.quiet; ctx.font = `500 36px ${SANS}`;
      wrap(ctx, 'Seven cases. Real Indian rules. Witnesses voiced by on-device AI. Free, no sign-up.', 72, 410, W - 144, 50, 3);
      const links: [string, string][] = [['Play free', 'play.ainpm.in'], ['How it was built', 'ainpm.in/work/compliance-jasoos'], ['AI-native product management', 'ainpm.in']];
      let y = 620;
      for (const [k, v] of links) {
        ctx.fillStyle = C.raised; ctx.fillRect(72, y - 62, W - 144, 110);
        ctx.fillStyle = C.saffronB; ctx.fillRect(72, y - 62, 8, 110);
        ctx.fillStyle = C.quiet; ctx.font = `600 26px ${SANS}`; ctx.fillText(k.toUpperCase(), 110, y - 20);
        ctx.fillStyle = C.teal; ctx.font = `700 38px ${MONO}`; ctx.fillText(v, 110, y + 28);
        y += 150;
      }
      ctx.fillStyle = C.paper; ctx.font = `600 32px ${SANS}`; ctx.fillText('Links are in the first comment, too.', 72, y + 30);
    },
  ];
}

async function canvasFor(draw: Slide, s: ShareInfo, page: number, of: number): Promise<HTMLCanvasElement> {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  frame(ctx, s, page, of);
  draw(ctx);
  return cv;
}

/** The single portrait image: the verdict slide. */
export async function drawImage(s: ShareInfo): Promise<Blob> {
  await fonts();
  const cv = await canvasFor(slides(s)[3], s, 1, 1);
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = C.paper; ctx.font = `700 54px ${SERIF}`;
  const px = fit(ctx, s.c.title, (p) => `700 ${p}px ${SERIF}`, 54, 34, W - 144, 1);
  ctx.font = `700 ${px}px ${SERIF}`; ctx.fillText(s.c.title, 72, 160);
  return await new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('could not draw the image'))), 'image/png'));
}

// ---------- minimal PDF writer: one full-page JPEG per slide ----------
function b64ToBytes(b64: string): Uint8Array { const bin = atob(b64); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }

export function buildPdf(jpegs: Uint8Array[], w = W, hh = H): Blob {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let len = 0;
  const push = (x: Uint8Array | string) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n: number, body: (string | Uint8Array)[]) => { offsets[n] = len; push(`${n} 0 obj\n`); body.forEach(push); push('\nendobj\n'); };
  const pts = { w: (w * 72) / 144, h: (hh * 72) / 144 }; // 540 x 675 pt page
  const n = jpegs.length;
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
  obj(2, [`<< /Type /Pages /Count ${n} /Kids [${jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`]);
  jpegs.forEach((jpg, i) => {
    const page = 3 + i * 3, img = page + 1, content = page + 2;
    const draw = `q ${pts.w} 0 0 ${pts.h} 0 0 cm /Im0 Do Q`;
    obj(page, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pts.w} ${pts.h}] /Resources << /XObject << /Im0 ${img} 0 R >> >> /Contents ${content} 0 R >>`]);
    obj(img, [`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${hh} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`, jpg, '\nendstream']);
    obj(content, [`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`]);
  });
  const xref = len;
  const total = 3 + n * 3;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let i = 1; i < total; i++) push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${total} /Root 1 0 R /Info << /Title (Compliance Jasoos case file) /Author (Compliance Jasoos by Ian Pinto) >> >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(len); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return new Blob([out], { type: 'application/pdf' });
}

export async function drawCarousel(s: ShareInfo): Promise<{ pdf: Blob; previews: string[] }> {
  await fonts();
  const all = slides(s);
  const jpegs: Uint8Array[] = [];
  const previews: string[] = [];
  for (let i = 0; i < all.length; i++) {
    const cv = await canvasFor(all[i], s, i + 1, all.length);
    const url = cv.toDataURL('image/jpeg', 0.9);
    previews.push(url);
    jpegs.push(b64ToBytes(url.split(',')[1]));
  }
  return { pdf: buildPdf(jpegs), previews };
}

// ---------- the share panel ----------
function save(blob: Blob, name: string): void {
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
}

export function sharePanel(s: ShareInfo): HTMLElement {
  const status = h('p', { class: 'small muted', role: 'status' });
  const strip = h('div', { class: 'slides', role: 'list', 'aria-label': 'Carousel slides preview' });
  const base = `compliance-jasoos-case-${pad(s.c.number)}`;
  // Blank slide shapes hold the space while the carousel is drawn.
  strip.append(...Array.from({ length: 6 }, () => h('div', { class: 'slide-wait', 'aria-hidden': 'true' })));
  let pdf: Blob | null = null, img: Blob | null = null;
  void drawCarousel(s).then((r) => {
    pdf = r.pdf;
    strip.replaceChildren(...r.previews.map((u, i) => h('img', { src: u, role: 'listitem', alt: `Slide ${i + 1}` })));
  }).catch((e) => { strip.replaceChildren(); status.textContent = (e as Error).message; });
  void drawImage(s).then((b) => { img = b; }).catch(() => { /* carousel still works */ });

  const say = (t: string) => { status.textContent = t; announce(t); };
  const copy = async (text: string, done: string) => { try { await navigator.clipboard.writeText(text); say(done); } catch { say('Could not copy automatically; select the text below.'); } };
  const btn = (label: string, cls: string, fn: () => void) => { const b = h('button', { class: `btn small ${cls}`, type: 'button' }, label); b.addEventListener('click', fn); return b; };

  const postBox = h('textarea', { class: 'share-text', readonly: true, rows: 7, 'aria-label': 'LinkedIn post text' });
  postBox.value = postText(s);
  const commentBox = h('textarea', { class: 'share-text', readonly: true, rows: 3, 'aria-label': 'First comment text' });
  commentBox.value = firstComment();

  const step = (n: number, title: string, ...kids: (Node | null)[]) => h('li', { class: 'share-step' }, h('span', { class: 'step-n', 'aria-hidden': 'true' }, String(n)), h('div', {}, h('strong', {}, title), ...kids.filter((k): k is Node => k !== null)));
  const native = 'canShare' in navigator ? btn('Share image…', 'ghost', async () => {
    if (!img) return;
    try { await navigator.share({ files: [new File([img], `${base}.png`, { type: 'image/png' })], text: postText(s) }); } catch { /* cancelled */ }
  }) : null;

  const direct = h('a', { class: 'btn li-btn small', href: `#/post/${s.c.id}` }, 'Post directly to LinkedIn');
  return h('section', { class: 'share' },
    h('p', { class: 'kicker' }, 'Share your verdict'),
    h('h2', {}, 'Post it on LinkedIn'),
    h('div', { class: 'actions direct' }, direct, h('span', { class: 'muted small' }, 'One click with Sign in with LinkedIn, or do it by hand:')),
    h('p', { class: 'muted small' }, `Spoiler-free: it shows how you played (${resultLine(s)}), never who did it or which rule. Everything is drawn on your device.`),
    strip,
    h('ol', { class: 'share-steps' },
      step(1, 'Download the case file', h('p', { class: 'muted small' }, 'A 6-slide PDF carousel. On LinkedIn: Start a post → More (+) → Add a document → give it a title.'),
        h('div', { class: 'actions' }, btn('Download carousel (PDF)', 'ghost', () => { if (pdf) { save(pdf, `${base}-carousel.pdf`); say('Saved the carousel PDF.'); } }),
          btn('Or a single image', 'ghost', () => { if (img) { save(img, `${base}.png`); say('Saved the portrait image (1080 × 1350).'); } }), native)),
      step(2, 'Paste the post text', h('p', { class: 'muted small' }, 'Hook first, no links (links in the post cut reach).'),
        h('div', { class: 'actions' }, btn('Copy post text', 'ghost', () => void copy(postText(s), 'Post text copied.')),
          h('a', { class: 'btn small ghost', href: 'https://www.linkedin.com/feed/?shareActive=true', target: '_blank', rel: 'noopener' }, 'Open LinkedIn')), postBox),
      step(3, 'Add the links as the first comment', h('p', { class: 'muted small' }, 'Right after posting, comment with the game, your case study and ainpm.in.'),
        h('div', { class: 'actions' }, btn('Copy first comment', 'ghost', () => void copy(firstComment(), 'First comment copied.'))), commentBox),
    ),
    status,
  );
}
