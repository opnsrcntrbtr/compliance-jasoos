import { beforeEach, describe, expect, test } from 'vitest';
import { kv, resetKv, redisReply, mockRes } from './fake-redis';
import { handle as start } from '../server/api/auth/linkedin/start';
import { handle as callback } from '../server/api/auth/linkedin/callback';
import { handle as me } from '../server/api/me';
import { handle as leagues } from '../server/api/leagues';
import { handle as board } from '../server/api/leaderboard';
import { handle as score } from '../server/api/score';
import { handle as post } from '../server/api/linkedin/post';
import { handle as logout } from '../server/api/auth/logout';
import { encrypt, decrypt } from '../server/lib/auth';
import { CASES } from '../src/content';
import { newState, discover, accuse } from '../src/engine/engine';

const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const ORIGIN = 'https://play.ainpm.in';

// One fake fetch for Upstash and LinkedIn. `li` records LinkedIn calls so tests can inspect them.
let li: { url: string; method: string; body?: unknown; headers?: Record<string, string> }[] = [];
let tokenScope = 'openid profile';
let postStatus = 201;
let docStates: string[] = []; // successive GET /rest/documents/{urn} statuses; empty means AVAILABLE
let commentFails = 0; // how many comment attempts fail before one succeeds
const noSleep = async () => undefined;
const fake = (async (url: string, init: RequestInit = {}) => {
  const u = String(url);
  if (u.startsWith('https://fake.upstash.io')) return new Response(JSON.stringify(redisReply(JSON.parse(String(init.body)))), { status: 200 });
  li.push({ url: u, method: init.method ?? 'GET', body: init.body, headers: init.headers as Record<string, string> });
  if (u.includes('/oauth/v2/accessToken')) return new Response(JSON.stringify({ access_token: 'AT-123', expires_in: 5184000, scope: tokenScope }), { status: 200 });
  if (u.includes('/v2/userinfo')) return new Response(JSON.stringify({ sub: 'abc123', name: 'Ian Pinto', given_name: 'Ian', family_name: 'Pinto', picture: 'https://media.licdn.com/p.jpg' }), { status: 200 });
  if (u.includes('/rest/documents?action=initializeUpload')) return new Response(JSON.stringify({ value: { uploadUrl: 'https://upload.linkedin.test/u1', document: 'urn:li:document:D1' } }), { status: 200 });
  if (u.startsWith('https://upload.linkedin.test')) return new Response('', { status: 201 });
  if (u.endsWith('/rest/posts')) return new Response('', { status: postStatus, headers: { 'x-restli-id': 'urn:li:share:P1' } });
  if (u.includes('/rest/documents/')) return new Response(JSON.stringify({ status: docStates.shift() ?? 'AVAILABLE' }), { status: 200 });
  if (u.includes('/socialActions/')) return commentFails-- > 0 ? new Response('{}', { status: 404 }) : new Response('{}', { status: 201 });
  return new Response('not found', { status: 404 });
}) as unknown as typeof fetch;

const cookieFrom = (r: ReturnType<typeof mockRes>) => String(r.headers['Set-Cookie']).split(';')[0];
const req = (method: string, extra: Partial<{ query: Record<string, string>; body: unknown; cookie: string }> = {}) =>
  ({ method, headers: { origin: ORIGIN, ...(extra.cookie ? { cookie: extra.cookie } : {}) }, query: extra.query, body: extra.body });

async function signIn(scope: 'basic' | 'post' = 'basic'): Promise<string> {
  tokenScope = scope === 'post' ? 'openid profile w_member_social' : 'openid profile';
  const s = mockRes(); await start(req('GET', { query: { scope, ret: '#/leaderboard' } }), s, fake);
  const state = new URL(String(s.headers.Location)).searchParams.get('state')!;
  const c = mockRes(); await callback(req('GET', { query: { code: 'CODE', state } }), c, fake);
  return cookieFrom(c);
}
function perfect(i: number) {
  const c = CASES[i]; const st = newState(c); discover(st, c.solution.proof);
  accuse(c, st, c.solution.culprit, c.solution.rule, c.solution.proof);
  return { v: 1, caseId: c.id, score: st.score, found: st.found, attempts: st.attempts };
}

beforeEach(() => {
  resetKv(); li = []; postStatus = 201;
  env.KV_REST_API_URL = 'https://fake.upstash.io'; env.KV_REST_API_TOKEN = 't';
  env.LINKEDIN_CLIENT_ID = 'cid'; env.LINKEDIN_CLIENT_SECRET = 'secret';
});

describe('sign in with LinkedIn', () => {
  test('feature is off until the app is configured', async () => {
    delete env.LINKEDIN_CLIENT_ID;
    const r = mockRes(); await me(req('GET'), r, fake);
    expect(r.body).toEqual({ enabled: false, signedIn: false });
  });
  test('start asks only for openid and profile by default, with a state', async () => {
    const r = mockRes(); await start(req('GET', { query: { ret: '#/case/x' } }), r, fake);
    const loc = new URL(String(r.headers.Location));
    expect(loc.origin).toBe('https://www.linkedin.com');
    expect(loc.searchParams.get('scope')).toBe('openid profile');
    expect(loc.searchParams.get('state')).toHaveLength(32);
  });
  test('callback with an unknown state is refused', async () => {
    const r = mockRes(); await callback(req('GET', { query: { code: 'C', state: 'forged' } }), r, fake);
    expect(String(r.headers.Location)).toContain('error=expired');
    expect(r.headers['Set-Cookie']).toBeUndefined();
  });
  test('a cancelled consent returns to the game without a session', async () => {
    const r = mockRes(); await callback(req('GET', { query: { error: 'user_cancelled_login', state: 'x' } }), r, fake);
    expect(String(r.headers.Location)).toContain('error=cancelled');
  });
  test('first sign-in creates a session, hides the name until the player chooses, and stores no token without posting consent', async () => {
    const cookie = await signIn();
    expect(cookie).toMatch(/^cd_sess=/);
    const r = mockRes(); await me(req('GET', { cookie }), r, fake);
    expect(r.body).toMatchObject({ signedIn: true, name: 'Ian Pinto', first: 'Ian', display: 'pending', canPost: false });
    expect(kv.has('litok:abc123')).toBe(false);
    // the session id is stored hashed, never raw
    expect([...kv.keys()].some((k) => k.includes(cookie.split('=')[1]))).toBe(false);
  });
  test('posting consent stores the token encrypted', async () => {
    const cookie = await signIn('post');
    const box = String(kv.get('litok:abc123'));
    expect(box).not.toContain('AT-123');
    expect(await decrypt(box, 'secret')).toBe('AT-123');
    const r = mockRes(); await me(req('GET', { cookie }), r, fake);
    expect(r.body).toMatchObject({ canPost: true });
  });
  test('encryption is tamper-evident', async () => {
    const box = await encrypt('hello', 'k');
    expect(await decrypt(box.slice(0, -2) + 'AA', 'k')).toBeNull();
    expect(await decrypt(box, 'other')).toBeNull();
  });
  test('writes from other sites are refused', async () => {
    const cookie = await signIn();
    const r = mockRes(); await me({ method: 'POST', headers: { origin: 'https://evil.example', cookie }, body: { display: 'name' } }, r, fake);
    expect(r.code).toBe(403);
  });
  test('logout ends the session', async () => {
    const cookie = await signIn();
    const o = mockRes(); await logout(req('POST', { cookie }), o, fake);
    const r = mockRes(); await me(req('GET', { cookie }), r, fake);
    expect(r.body).toMatchObject({ signedIn: false });
  });
});

describe('names on boards and codename ownership', () => {
  test('name shows only after opting in; anonymous posts to a linked codename are refused', async () => {
    const cookie = await signIn();
    const s1 = mockRes(); await score(req('POST', { cookie, body: { ...perfect(0), codename: 'Palash Heron 42' } }), s1, fake);
    expect(s1.code).toBe(200);
    const b1 = mockRes(); await board(req('GET', { query: { board: 'total' } }), b1, fake);
    expect((b1.body as { rows: { name?: string }[] }).rows[0].name).toBeUndefined();
    const m = mockRes(); await me(req('POST', { cookie, body: { display: 'name' } }), m, fake);
    const b2 = mockRes(); await board(req('GET', { query: { board: 'total' } }), b2, fake);
    expect((b2.body as { rows: unknown[] }).rows[0]).toMatchObject({ codename: 'Palash Heron 42', name: 'Ian Pinto', verified: true });
    const anon = mockRes(); await score(req('POST', { body: { ...perfect(1), codename: 'Palash Heron 42' } }), anon, fake);
    expect(anon.code).toBe(409);
  });
  test('deleting the account removes name, token and alias but keeps anonymous scores', async () => {
    const cookie = await signIn('post');
    await score(req('POST', { cookie, body: { ...perfect(0), codename: 'Gulmohar Owl 11' } }), mockRes(), fake);
    await me(req('POST', { cookie, body: { display: 'name' } }), mockRes(), fake);
    const d = mockRes(); await me(req('DELETE', { cookie }), d, fake);
    expect(d.code).toBe(200);
    expect(kv.has('user:abc123') || kv.has('litok:abc123') || kv.has('alias:Gulmohar Owl 11')).toBe(false);
    const b = mockRes(); await board(req('GET', { query: { board: 'total' } }), b, fake);
    expect((b.body as { rows: { codename: string; name?: string }[] }).rows[0]).toMatchObject({ codename: 'Gulmohar Owl 11' });
    expect((b.body as { rows: { name?: string }[] }).rows[0].name).toBeUndefined();
  });
});

describe('leagues', () => {
  test('create, join by link, and rank members', async () => {
    const owner = await signIn();
    await score(req('POST', { cookie: owner, body: { ...perfect(0), codename: 'Gulmohar Owl 11' } }), mockRes(), fake);
    const c = mockRes(); await leagues(req('POST', { cookie: owner, body: { action: 'create' } }), c, fake);
    const { id, name } = c.body as { id: string; name: string };
    expect(name).toBe("Ian's Adda");
    // a second member (a different LinkedIn account)
    kv.set('sess:other', 'zzz'); // simulate an existing session by seeding a user with a codename
    kv.set('user:zzz', new Map([['first', 'Asha'], ['codename', 'Jheel Lynx 70'], ['display', 'codename']]));
    kv.set('alias:Jheel Lynx 70', 'zzz');
    // join through the API with a real session for that member
    const { sha256 } = await import('../server/lib/auth');
    kv.set(`sess:${await sha256('member-session-token-000')}`, 'zzz');
    const j = mockRes(); await leagues(req('POST', { cookie: 'cd_sess=member-session-token-000', body: { action: 'join', id } }), j, fake);
    expect(j.code).toBe(200);
    const b = mockRes(); await board(req('GET', { query: { board: 'league', league: id, me: 'Jheel Lynx 70' } }), b, fake);
    expect(b.body).toMatchObject({ league: { id, name: "Ian's Adda" }, count: 2, rows: [{ codename: 'Gulmohar Owl 11', score: 110, rank: 1 }, { codename: 'Jheel Lynx 70', score: 0, rank: 2 }], me: { rank: 2 } });
    const info = mockRes(); await leagues(req('GET', { query: { id }, cookie: 'cd_sess=member-session-token-000' }), info, fake);
    expect(info.body).toMatchObject({ members: 2, joined: true, ownerFirst: 'Ian' });
  });
  test('leagues need sign-in', async () => {
    const r = mockRes(); await leagues(req('POST', { body: { action: 'create' } }), r, fake);
    expect(r.code).toBe(401);
  });
});

describe('direct posting', () => {
  const pdf = btoa('%PDF-1.4\n...fake...');
  test('uploads the document, publishes the post as the member, then comments the links', async () => {
    const cookie = await signIn('post');
    const r = mockRes(); await post(req('POST', { cookie, body: { caseId: CASES[0].id, pdf, commentary: 'Hook line', comment: 'Links' } }), r, fake, noSleep);
    expect(r.body).toMatchObject({ ok: true, urn: 'urn:li:share:P1', url: 'https://www.linkedin.com/feed/update/urn:li:share:P1/', commented: true });
    const p = li.find((x) => x.url.endsWith('/rest/posts'))!;
    const sent = JSON.parse(String(p.body));
    expect(sent).toMatchObject({ author: 'urn:li:person:abc123', visibility: 'PUBLIC', content: { media: { id: 'urn:li:document:D1' } } });
    expect(p.headers!['LinkedIn-Version']).toMatch(/^\d{6}$/);
  });
  test('waits for LinkedIn to finish processing the PDF before posting, and retries the first comment', async () => {
    const cookie = await signIn('post');
    li = []; docStates = ['PROCESSING', 'PROCESSING', 'AVAILABLE']; commentFails = 2;
    const r = mockRes(); await post(req('POST', { cookie, body: { caseId: CASES[0].id, pdf, commentary: 'Hook', comment: 'Links' } }), r, fake, noSleep);
    expect(r.body).toMatchObject({ ok: true, commented: true, processing: false });
    const order = li.map((x) => (x.url.includes('/rest/documents/') ? 'status' : x.url.endsWith('/rest/posts') ? 'post' : x.url.includes('/socialActions/') ? 'comment' : 'other')).filter((x) => x !== 'other');
    expect(order).toEqual(['status', 'status', 'status', 'post', 'comment', 'comment', 'comment']);
  });
  test('a PDF LinkedIn cannot process is reported, not posted', async () => {
    const cookie = await signIn('post');
    li = []; docStates = ['PROCESSING_FAILED'];
    const r = mockRes(); await post(req('POST', { cookie, body: { caseId: CASES[0].id, pdf, commentary: 'Hook' } }), r, fake, noSleep);
    expect(r.code).toBe(502);
    expect(li.some((x) => x.url.endsWith('/rest/posts'))).toBe(false);
  });
  test('without posting consent it asks to re-authorise', async () => {
    const cookie = await signIn('basic');
    const r = mockRes(); await post(req('POST', { cookie, body: { caseId: CASES[0].id, pdf, commentary: 'x' } }), r, fake, noSleep);
    expect(r.body).toMatchObject({ reauth: true });
  });
  test('non-PDF uploads are refused', async () => {
    const cookie = await signIn('post');
    const r = mockRes(); await post(req('POST', { cookie, body: { caseId: CASES[0].id, pdf: btoa('<html>'), commentary: 'x' } }), r, fake, noSleep);
    expect(r.code).toBe(400);
  });
  test('an expired LinkedIn token drops posting permission and asks to sign in again', async () => {
    const cookie = await signIn('post');
    postStatus = 401;
    const r = mockRes(); await post(req('POST', { cookie, body: { caseId: CASES[0].id, pdf, commentary: 'x' } }), r, fake, noSleep);
    expect(r.body).toMatchObject({ reauth: true });
    expect(kv.has('litok:abc123')).toBe(false);
  });
});

describe('codename migration on the server', () => {
  test('moves old codenames everywhere and keeps scores', async () => {
    const { resetMigrationCache } = await import('../server/lib/migrate');
    resetMigrationCache();
    kv.set('lb:total', new Map([['Hushed Falcon 58', 100]]));
    kv.set('lb:guaranteed-return-bot', new Map([['Hushed Falcon 58', 100]]));
    kv.set('best:Hushed Falcon 58', new Map([['guaranteed-return-bot', '100']]));
    kv.set('cleanby:Hushed Falcon 58', new Set(['guaranteed-return-bot']));
    kv.set('clean:guaranteed-return-bot', new Set(['Hushed Falcon 58']));
    kv.set('alias:Hushed Falcon 58', 'abc123');
    kv.set('user:abc123', new Map([['codename', 'Hushed Falcon 58'], ['display', 'name'], ['name', 'Ian Pinto']]));
    const b = mockRes(); await board(req('GET', { query: { board: 'total', me: 'Hushed Falcon 58' } }), b, fake);
    expect(b.body).toMatchObject({ rows: [{ codename: 'Khufiya Falcon 58', score: 100, name: 'Ian Pinto', clean: 1 }], me: { rank: 1 } });
    expect(kv.has('best:Khufiya Falcon 58') && kv.has('alias:Khufiya Falcon 58') && !kv.has('alias:Hushed Falcon 58')).toBe(true);
    expect((kv.get('user:abc123') as Map<string, string>).get('codename')).toBe('Khufiya Falcon 58');
    expect(kv.has('migrated:codenames-v2')).toBe(true);
  });
});
