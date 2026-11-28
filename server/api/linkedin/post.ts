// POST /api/linkedin/post {caseId, pdf (base64), commentary, comment}
// Publishes the case-file carousel as a LinkedIn document post on the signed-in member's profile,
// waits for LinkedIn to finish processing the PDF, then adds the links as the first comment. Needs the member's w_member_social consent.
import { body, cors, sameSiteWrite, type Req, type Res } from '../../lib/http.js';
import { pipeline } from '../../lib/redis.js';
import { currentUser, decrypt, linkedInConfig } from '../../lib/auth.js';
import { addComment, LinkedInError, postDocument, postUrl, type Sleep } from '../../lib/linkedin.js';
import { CASES } from '../../lib/shared/cases.js';

const MAX_PDF = 3_500_000, PER_DAY = 5;

function fromB64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function handle(req: Req, res: Res, f: typeof fetch = fetch, sleep?: Sleep): Promise<void> {
  if (cors(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST' || !sameSiteWrite(req)) { res.status(405).json({ error: 'POST from the game only' }); return; }
  const cfg = linkedInConfig();
  if (!cfg) { res.status(503).json({ error: 'LinkedIn posting is not set up yet' }); return; }
  try {
    const sub = await currentUser(req, f);
    if (!sub) { res.status(401).json({ error: 'sign in with LinkedIn first', reauth: true }); return; }
    const [box] = await pipeline([['GET', `litok:${sub}`]], f);
    const token = typeof box === 'string' ? await decrypt(box, cfg.clientSecret) : null;
    if (!token) { res.status(401).json({ error: 'allow posting on LinkedIn first', reauth: true }); return; }

    const b = body(req);
    const c = CASES.find((x) => x.id === b.caseId);
    if (!c) { res.status(400).json({ error: 'unknown case' }); return; }
    const commentary = String(b.commentary ?? '').slice(0, 3000);
    const comment = String(b.comment ?? '').slice(0, 1250);
    const b64 = String(b.pdf ?? '');
    if (!commentary.trim() || !b64) { res.status(400).json({ error: 'post text and carousel are required' }); return; }
    const pdf = fromB64(b64);
    if (pdf.length > MAX_PDF || String.fromCharCode(...pdf.slice(0, 5)) !== '%PDF-') { res.status(400).json({ error: 'the carousel must be a PDF under 3.5 MB' }); return; }

    const day = new Date().toISOString().slice(0, 10);
    const [n] = await pipeline([['INCR', `postlim:${sub}:${day}`], ['EXPIRE', `postlim:${sub}:${day}`, 90000]], f);
    if (Number(n) > PER_DAY) { res.status(429).json({ error: `up to ${PER_DAY} posts a day from the game` }); return; }

    const title = `Compliance Detective · Case ${String(c.number).padStart(2, '0')}: ${c.title}`;
    const { urn, ready } = await postDocument(cfg, token, sub, pdf, title, commentary, f, sleep);
    const commented = comment.trim() ? await addComment(cfg, token, sub, urn, comment, f, sleep) : false;
    res.status(200).json({ ok: true, urn, url: postUrl(urn), commented, processing: !ready });
  } catch (e) {
    if (e instanceof LinkedInError && e.status === 401) {
      const sub = await currentUser(req, f).catch(() => null);
      if (sub) await pipeline([['DEL', `litok:${sub}`], ['HSET', `user:${sub}`, 'canPost', '0']], f).catch(() => undefined);
      res.status(401).json({ error: 'LinkedIn asked you to sign in again', reauth: true });
      return;
    }
    res.status(502).json({ error: e instanceof LinkedInError ? e.message : 'LinkedIn did not accept the post' });
  }
}

export default function handler(req: Req, res: Res): Promise<void> { return handle(req, res); }
