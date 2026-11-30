import { afterEach, describe, expect, it, vi } from 'vitest';
import { CASES, RULES } from '../src/content';
import { NEXT_LINES, SCREEN_LINES, lineProblems, type CaseSnapshot, type GuideScreen } from '../src/learning/guide';
import { AI_NOTE, ASK_TIMEOUT_MS, HOW_TO_PLAY, NanoGuide, guideFallback, guideSchema, guideSystemPrompt, questionBlocked, replyBlocked } from '../src/ai/guide-nano';

const SCREENS: GuideScreen[] = ['case', 'results', 'review', 'home'];
const snap = (o: Partial<CaseSnapshot> = {}): CaseSnapshot => ({ asked: 0, pinned: 0, culprit: false, rule: false, ...o });
const SECRETS = [
  ...CASES.flatMap((c) => [c.title, ...c.suspects.map((s) => s.name), ...c.witnesses.map((w) => w.name), ...c.facts.map((f) => f.title)]),
  ...RULES.flatMap((r) => [r.short, r.id]),
];

describe('what the model is told', () => {
  it.each(SCREENS)('holds no case content, rule or regulator on the %s screen', (screen) => {
    const prompt = guideSystemPrompt(screen).toLowerCase();
    for (const secret of SECRETS) expect(prompt.includes(secret.toLowerCase()), secret).toBe(false);
    expect(prompt).not.toMatch(/\b(sebi|rbi|cert-?in|dpdp|meity|irdai)\b/);
    expect(prompt).toContain(SCREEN_LINES[screen].toLowerCase());
    expect(prompt.match(/\d+/g)?.every((n) => n === '10')).toBe(true);
  });
  it('asks for a line and a topic only', () => {
    expect(guideSchema()).toMatchObject({ type: 'object', required: ['line', 'topic'], additionalProperties: false });
  });
  it('labels AI answers', () => { expect(AI_NOTE).toMatch(/can be wrong/); });
});

describe('written help lines', () => {
  it.each(Object.values(HOW_TO_PLAY))('is safe: %s', (line) => { expect(lineProblems(line, CASES, RULES)).toEqual([]); });
});

describe('questions the model never sees', () => {
  const c = CASES[0];
  it.each([
    `Is ${c.suspects[0].name} the one?`,
    `Is ${c.witnesses[0].name.split(' ')[0]} guilty?`,
    `Did ${c.firm.split(' ')[0]} do it?`,
    `Does ${RULES[0].short} apply?`,
    'Is this against SEBI rules?',
    'Is that illegal?',
    'Who is the culprit?',
    'Which law did they break?',
    'What does the IT Act say?',
    'Does the Companies Act cover this?',
    'Would a regulator mind?',
    'Is the vendor responsible?',
    'Should I blame the sales team?',
    'Who did it?',
    'Is the firm at fault?',
  ])('blocks: %s', (q) => { expect(questionBlocked(q)).toBe(true); });
  it.each(['How do I pin a card?', 'What do I do now?', 'What is a hint?', 'How is my score worked out?', 'Can the investors panel be closed?'])('lets through: %s', (q) => {
    expect(questionBlocked(q)).toBe(false);
  });
});

describe('replies that are replaced', () => {
  it.each([
    ['empty', '  '],
    ['names a suspect', `Look at ${CASES[0].suspects[0].name}.`],
    ['names a person by first name', `Ask ${CASES[0].witnesses[0].name.split(' ')[0]} again.`],
    ['names a firm', `${CASES[0].firm.split(' ')[0]} is worth a look.`],
    ['names a regulator', 'The SEBI one fits.'],
    ['states a number', 'You have 3 tries.'],
    ['runs long', 'One. Two. Three.'],
    ['talks about law', 'That would be against the law.'],
    ['states what an Act requires', 'The IT Act requires consent.'],
    ['names an Act', 'Check the Companies Act.'],
    ['speaks of a regulator', 'The regulator would object.'],
    ['speaks of guidelines', 'Follow the lending guidelines.'],
    ['speaks of a statute', 'A statute covers it.'],
    ['says who is responsible', 'The vendor is responsible.'],
    ['says who is accountable', 'The firm is accountable, not the vendor.'],
    ['says who to blame', 'Blame the sales team.'],
    ['says who is at fault', 'The bank was at fault.'],
    ['says who did it', 'The vendor did it.'],
    ['judges guilt', 'They look guilty to me.'],
    ['judges a breach', 'This was a breach.'],
    ['agrees with the player', 'Yes, that is the one.'],
    ['rambles', 'word '.repeat(61)],
  ])('%s', (_what, line) => { expect(replyBlocked(line)).toBe(true); });
  it.each([...Object.values(HOW_TO_PLAY), ...Object.values(NEXT_LINES), ...Object.values(SCREEN_LINES)])('does not block a model that repeats the written help: %s', (line) => {
    // The two-sentence and length limits still apply; none of these lines may trip the verdict filter.
    expect(replyBlocked(line)).toBe(false);
  });
  it('passes clean game help', () => {
    expect(replyBlocked('Open the evidence board and press a card to pin it.')).toBe(false);
  });
});

describe('written fallback', () => {
  it('answers what to do next from progress', () => {
    expect(guideFallback('what now?', snap({ asked: 2 }), 'case').text).toBe(NEXT_LINES.pin);
    expect(guideFallback('I am stuck', snap(), 'case').text).toBe(NEXT_LINES.ask);
  });
  it('explains the screen when asked, or when there is no progress to report', () => {
    expect(guideFallback('what is this screen', snap(), 'case').text).toBe(SCREEN_LINES.case);
    expect(guideFallback('what next', null, 'review').text).toBe(SCREEN_LINES.review);
  });
  it.each(['How do I start?', 'Where do I begin?'])('answers “%s” with the next step, not a refusal', (q) => {
    expect(guideFallback(q, snap(), 'case').text).toBe(NEXT_LINES.ask);
  });
  it('matches hints and scores', () => {
    expect(guideFallback('can I get a hint', snap(), 'case').text).toBe(HOW_TO_PLAY.hint);
    expect(guideFallback('how do points work', snap(), 'case').text).toBe(HOW_TO_PLAY.accuse);
  });
  it('says it only helps with play for anything else', () => {
    expect(guideFallback('what is the weather', snap(), 'case').text).toBe(HOW_TO_PLAY.only);
  });
  it('is only ever read on the device, because the typed question chose it', () => {
    expect(guideFallback('hint', snap(), 'case').ref).toEqual({ kind: 'generated', text: HOW_TO_PLAY.hint });
  });
});

describe('asking the model', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  const prompts: string[] = [];
  let destroyed = 0;
  const stub = (reply: () => Promise<string>) => {
    prompts.length = 0; destroyed = 0;
    const session = () => ({
      prompt: (input: string) => { prompts.push(input); return reply(); },
      clone: async () => session(),
      destroy: () => { destroyed++; },
    });
    vi.stubGlobal('LanguageModel', { availability: async () => 'available', create: async () => session() });
  };
  const say = (line: string, topic = 'how-to-play') => async () => JSON.stringify({ line, topic });

  it('returns a clean reply, marked as AI and kept on the device', async () => {
    stub(say('Press a card to pin it.'));
    const r = await new NanoGuide('case').ask('How do I pin?', snap({ asked: 1 }));
    expect(r).toEqual({ text: 'Press a card to pin it.', ref: { kind: 'generated', text: 'Press a card to pin it.' }, ai: true });
    expect(prompts[0]).toContain('has pinned nothing');
    expect(destroyed).toBe(1); // the per-turn clone
  });
  it.each([
    ['a blocked reply', say(`Look at ${CASES[0].suspects[0].name}.`)],
    ['an off-topic reply', say('I like rain.', 'other')],
    ['broken JSON', async () => 'nonsense'],
    ['an error', async () => { throw new Error('boom'); }],
  ])('falls back to written text for %s', async (_what, reply) => {
    stub(reply as () => Promise<string>);
    const r = await new NanoGuide('case').ask('can I get a hint', snap());
    expect(r).toMatchObject({ text: HOW_TO_PLAY.hint, ai: false });
  });
  it('falls back when the model never answers', async () => {
    vi.useFakeTimers();
    stub(() => new Promise<string>(() => {}));
    const p = new NanoGuide('case').ask('can I get a hint', snap());
    await vi.advanceTimersByTimeAsync(ASK_TIMEOUT_MS + 10);
    expect(await p).toMatchObject({ text: HOW_TO_PLAY.hint, ai: false });
  });
  it('can start the model before the first question, and then reuses that session', async () => {
    stub(say('Press a card to pin it.'));
    const create = vi.spyOn((globalThis as unknown as { LanguageModel: { create: () => Promise<unknown> } }).LanguageModel, 'create');
    const g = new NanoGuide('case');
    g.warm(); g.warm();
    await g.ask('How do I pin?', snap());
    expect(create).toHaveBeenCalledTimes(1);
  });
  it('tries again on the question if warming failed', async () => {
    stub(say('Press a card to pin it.'));
    const lm = (globalThis as unknown as { LanguageModel: { create: () => Promise<unknown> } }).LanguageModel;
    const real = lm.create;
    lm.create = async () => { throw new Error('not yet'); };
    const g = new NanoGuide('case');
    g.warm();
    await new Promise((r) => setTimeout(r, 0));
    lm.create = real;
    expect(await g.ask('How do I pin?', snap())).toMatchObject({ ai: true });
  });
  it('never sends a blocked question to the model', async () => {
    stub(say('Yes.'));
    const r = await new NanoGuide('case').ask(`Is ${CASES[0].witnesses[0].name} guilty?`, snap());
    expect(prompts).toEqual([]);
    expect(r).toMatchObject({ text: HOW_TO_PLAY.only, ai: false });
  });
});
