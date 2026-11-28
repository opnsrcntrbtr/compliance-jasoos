// Share card for LinkedIn: an image drawn on this device plus ready-to-paste post text.
// Nothing is uploaded; the player downloads the image and posts it themselves.
import type { Case } from '../engine/types';
import { h, announce } from './dom';

export const CASE_STUDY = 'https://ainpm.in/work/compliance-detective/';
export const SITE = 'https://ainpm.in';
export const PLAY = 'https://play.ainpm.in';

export interface ShareInfo { c: Case; score: number; codename: string; rankTitle: string; boardRank?: number; badges: string[]; clean: boolean }

export function postText(s: ShareInfo): string {
  const rank = s.boardRank ? `, #${s.boardRank} overall` : '';
  return [
    `I just closed Case ${String(s.c.number).padStart(2, '0')}, ${s.c.title}, in Compliance Detective: ${s.score} points as ${s.codename} (${s.rankTitle}${rank})${s.clean ? ', with a clean solve' : ''}.`,
    '',
    'It is a free noir game for aspiring AI product managers: you question witnesses voiced by Chrome’s on-device Gemini Nano, pin the evidence, and name the real Indian rule an AI feature broke.',
    `Lesson from this case: ${s.c.debrief.lesson}`,
    '',
    `Play: ${PLAY}`,
    `How it was built (case study): ${CASE_STUDY}`,
    `More on AI-native product management by Ian Pinto: ${SITE}`,
    '',
    '#AIProductManagement #ResponsibleAI #ProductManagement',
  ].join('\n');
}

export const linkedInUrl = (): string => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(CASE_STUDY)}`;

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number, lines = 2): number {
  const words = text.split(' ');
  let line = '', n = 0;
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > max && line) {
      ctx.fillText(n === lines - 1 ? `${line}…` : line, x, y); y += lh; n++; line = w;
      if (n >= lines) return y;
    } else line = t;
  }
  if (line) { ctx.fillText(line, x, y); y += lh; }
  return y;
}

/** Draw a 1200 x 627 card (LinkedIn's link-image size) and return it as a PNG blob. */
export async function drawCard(s: ShareInfo): Promise<Blob> {
  try { await Promise.all(['700 64px "Source Serif 4"', '600 20px Inter', '700 20px "JetBrains Mono"'].map((f) => document.fonts.load(f))); } catch { /* system fonts are fine */ }
  const W = 1200, H = 627;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  // desk and lamp light
  ctx.fillStyle = '#14161a'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(980, -40, 40, 980, -40, 760);
  g.addColorStop(0, 'rgba(247,194,122,.55)'); g.addColorStop(.45, 'rgba(107,74,42,.25)'); g.addColorStop(1, 'rgba(20,22,26,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // manila file on the right
  ctx.save(); ctx.translate(780, 120); ctx.rotate(-0.03);
  ctx.fillStyle = '#efe4cc'; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  ctx.fillRect(0, 0, 340, 380); ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#1c1917'; ctx.font = '700 22px "JetBrains Mono", monospace'; ctx.fillText('CASE SCORE', 30, 52);
  ctx.fillStyle = '#9a4d06'; ctx.font = '700 120px "Source Serif 4", Georgia, serif'; ctx.fillText(String(s.score), 26, 178);
  ctx.fillStyle = '#57534e'; ctx.font = '600 22px Inter, system-ui, sans-serif'; ctx.fillText(`of 110 · ${s.rankTitle}`, 30, 216);
  if (s.boardRank) { ctx.fillStyle = '#0b5a54'; ctx.font = '700 26px Inter, system-ui, sans-serif'; ctx.fillText(`#${s.boardRank} on the leaderboard`, 30, 262); }
  ctx.fillStyle = '#1c1917'; ctx.font = '600 20px "JetBrains Mono", monospace'; ctx.fillText(s.codename, 30, 322);
  if (s.badges.length) { ctx.fillStyle = '#57534e'; ctx.font = '600 16px Inter, system-ui, sans-serif'; wrap(ctx, s.badges.join(' · '), 30, 352, 290, 20, 1); }
  ctx.restore();
  // stamp
  ctx.save(); ctx.translate(820, 560); ctx.rotate(-0.12);
  ctx.strokeStyle = '#4fd1c0'; ctx.lineWidth = 4; ctx.strokeRect(-10, -42, 340, 58);
  ctx.fillStyle = '#4fd1c0'; ctx.font = '800 30px "JetBrains Mono", monospace'; ctx.fillText(s.clean ? 'CLEAN SOLVE' : 'BREACH CONFIRMED', 8, 0);
  ctx.restore();
  // left: title block
  ctx.fillStyle = '#f0a04b'; ctx.font = '700 20px Inter, system-ui, sans-serif';
  ctx.fillText(`COMPLIANCE DETECTIVE · CASE ${String(s.c.number).padStart(2, '0')}`, 64, 96);
  ctx.fillStyle = '#e9e4da'; ctx.font = '700 60px "Source Serif 4", Georgia, serif';
  let y = wrap(ctx, s.c.title, 64, 176, 640, 68, 2);
  ctx.fillStyle = '#a8a29e'; ctx.font = '500 26px Inter, system-ui, sans-serif';
  y = wrap(ctx, s.c.tagline, 64, y + 10, 640, 36, 2);
  ctx.fillStyle = '#e9e4da'; ctx.font = 'italic 500 26px "Source Serif 4", Georgia, serif';
  wrap(ctx, `“${s.c.debrief.lesson}”`, 64, y + 30, 640, 36, 3);
  // footer links
  ctx.fillStyle = '#2c3038'; ctx.fillRect(64, 520, 640, 2);
  ctx.fillStyle = '#e9e4da'; ctx.font = '700 24px Inter, system-ui, sans-serif'; ctx.fillText('Play free: play.ainpm.in', 64, 560);
  ctx.fillStyle = '#4fd1c0'; ctx.font = '600 20px Inter, system-ui, sans-serif'; ctx.fillText('How it was built: ainpm.in/work/compliance-detective', 64, 592);
  ctx.fillStyle = '#a8a29e'; ctx.font = '500 16px Inter, system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillText('A game by Ian Pinto · ainpm.in', W - 40, 40); ctx.textAlign = 'left';
  return await new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('could not draw the card'))), 'image/png'));
}

/** The share panel on the debrief: preview, download, copy text, open LinkedIn. */
export function sharePanel(s: ShareInfo): HTMLElement {
  const img = h('img', { class: 'share-preview', alt: `Share card: ${s.c.title}, ${s.score} points` });
  const status = h('p', { class: 'small muted', role: 'status' });
  let blob: Blob | null = null;
  void drawCard(s).then((b) => { blob = b; img.src = URL.createObjectURL(b); }).catch((e) => { status.textContent = (e as Error).message; });
  const file = `compliance-detective-case-${String(s.c.number).padStart(2, '0')}-${s.score}.png`;
  const download = h('button', { class: 'btn small', type: 'button' }, 'Download image');
  download.addEventListener('click', () => {
    if (!blob) return;
    const a = h('a', { href: URL.createObjectURL(blob), download: file });
    document.body.append(a); a.click(); a.remove();
    status.textContent = `Saved ${file}. Attach it to your LinkedIn post.`;
  });
  const copy = h('button', { class: 'btn ghost small', type: 'button' }, 'Copy post text');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(postText(s)); status.textContent = 'Post text copied, with links to play.ainpm.in, the case study and ainpm.in.'; }
    catch { status.textContent = 'Could not copy automatically; select the text below.'; }
    announce(status.textContent ?? '');
  });
  const open = h('a', { class: 'btn ghost small', href: linkedInUrl(), target: '_blank', rel: 'noopener' }, 'Open LinkedIn');
  const nativeShare = 'canShare' in navigator ? h('button', { class: 'btn ghost small', type: 'button' }, 'Share…') : null;
  nativeShare?.addEventListener('click', async () => {
    if (!blob) return;
    const f = new File([blob], file, { type: 'image/png' });
    try { await navigator.share({ files: [f], text: postText(s) }); } catch { /* cancelled */ }
  });
  const text = h('textarea', { class: 'share-text', readonly: true, rows: 6, 'aria-label': 'LinkedIn post text' });
  text.value = postText(s);
  return h('section', { class: 'share' },
    h('div', {}, h('p', { class: 'kicker' }, 'Share your verdict'), h('h2', {}, 'Post it on LinkedIn'),
      h('p', { class: 'muted small' }, 'The image is drawn on your device; nothing is uploaded. Download it, copy the text, then attach the image to a LinkedIn post. The text links to the game, the case study and ainpm.in.'),
      h('div', { class: 'actions' }, download, copy, open, nativeShare), status, text),
    img,
  );
}
