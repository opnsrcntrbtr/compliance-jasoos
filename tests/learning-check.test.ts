import { describe, expect, it } from 'vitest';
import { CASES, RULES } from '../src/content';
import { inShortProblems, inventedSpecifics, packProblems, plainLine } from '../src/learning/check';
import type { CasePack, PlainRule } from '../src/learning/types';

const c = CASES[0]; // proof: chat-log, no-guardrail, vendor-contract, no-review
const q = (id: string) => ({ id, q: 'Who answers for what the assistant says?', options: [
  { text: 'The firm that shows the answer', right: true, why: 'The firm put it in front of its customer.' },
  { text: 'The company that supplied the model', right: false, why: 'Buying the model does not move the duty.' },
] });
const good = (): CasePack => ({
  caseId: c.id,
  link: {
    parts: [
      { id: 'output', label: 'Answers for what the tool puts out', span: 'for the output of those tools' },
      { id: 'bought', label: 'Applies to bought tools too', span: 'built in-house or bought from a third party' },
    ],
    cards: [
      { factId: 'chat-log', answer: 'output', why: 'This is what the tool put out.' },
      { factId: 'vendor-contract', answer: 'bought', why: 'The model came from a vendor.' },
    ],
  },
  fixes: [
    { id: 'a', text: 'Keep the claims filter on', fixes: true, why: 'It stops the claim.' },
    { id: 'b', text: 'Get compliance sign-off before launch', fixes: true, why: 'Someone checks the answers first.' },
    { id: 'c', text: 'Add a banner under the chat', fixes: false, why: 'The false answer still appears.' },
    { id: 'd', text: 'Change model vendor', fixes: false, why: 'The same settings could be chosen again.' },
  ],
  recall: [q('r1'), q('r2')],
  scenario: { ...q('s1'), story: 'A lender buys a chat tool, and it tells a customer something untrue.', same: 'The firm showed the answer, whoever built the tool.' },
});
const problems = (change: (p: CasePack) => void) => { const p = good(); change(p); return packProblems(p, CASES, RULES); };

describe('practice pack checks', () => {
  it('accepts a sound pack, with or without linking', () => {
    expect(packProblems(good(), CASES, RULES)).toEqual([]);
    expect(problems((p) => { p.link = null; })).toEqual([]);
  });
  it.each<[string, (p: CasePack) => void]>([
    ['a paraphrased part', (p) => { p.link!.parts[0].span = 'for what the tools produce'; }],
    ['one part', (p) => { p.link!.parts.pop(); }],
    ['four parts', (p) => { p.link!.parts.push({ id: 'x', label: 'x', span: 'investor data' }, { id: 'y', label: 'y', span: 'compliance with the law' }); }],
    ['four cards', (p) => { p.link!.cards.push({ factId: 'no-review', answer: 'none', why: 'w' }, { factId: 'no-guardrail', answer: 'none', why: 'w' }); }],
    ['a card that is not proof', (p) => { p.link!.cards[0].factId = 'launch-memo'; }],
    ['an answer naming no part', (p) => { p.link!.cards[0].answer = 'nope'; }],
    ['only one part in use', (p) => { p.link!.cards[0].answer = 'bought'; }],
    ['an unknown fact', (p) => { p.link!.cards[0].factId = 'ghost'; }],
    ['an unknown case', (p) => { p.caseId = 'ghost-case'; }],
    ['three fixes', (p) => { p.fixes.pop(); }],
    ['three that fix', (p) => { p.fixes[2].fixes = true; }],
    ['a missing reason', (p) => { p.fixes[0].why = ' '; }],
    ['two right options', (p) => { p.recall[0].options[1].right = true; }],
    ['a repeated question id', (p) => { p.recall[1].id = 'r1'; }],
    ['an invented legal reference', (p) => { p.scenario.story += ' This falls under section 43.'; }],
  ])('rejects %s', (_name, change) => {
    expect(problems(change).length).toBeGreaterThan(0);
  });
});

describe('invented specifics', () => {
  it('flags numbers, regulators and legal references the source lacks', () => {
    expect(inventedSpecifics('Report within 12 hours', 'within 6 hours')).not.toEqual([]);
    expect(inventedSpecifics('RBI says so', 'SEBI circular')).not.toEqual([]);
    expect(inventedSpecifics('See regulation 16D', 'regulation 16C')).not.toEqual([]);
    expect(inventedSpecifics('Under the Insurance Act', 'DPDP Act')).not.toEqual([]);
  });
  it('allows what the source says', () => {
    expect(inventedSpecifics('SEBI: report within 6 hours under regulation 16C', 'SEBI regulation 16C: within 6 hours')).toEqual([]);
    expect(inventedSpecifics('About 1,800 chats', 'on 1800 chats')).toEqual([]);
  });
});

describe('plain one-line rules', () => {
  const id = 'certin-6-hours';
  it('accepts a short faithful line', () => {
    expect(inShortProblems({ [id]: 'Report a data leak within 6 hours of noticing it.' }, RULES)).toEqual([]);
  });
  it.each<[string, Record<string, string>]>([
    ['too long', { [id]: 'word '.repeat(26).trim() }],
    ['a wrong number', { [id]: 'Report a data leak within 12 hours.' }],
    ['an unknown rule', { ghost: 'A line.' }],
    ['an empty line', { [id]: ' ' }],
  ])('rejects %s', (_n, lines) => {
    expect(inShortProblems(lines, RULES).length).toBeGreaterThan(0);
  });
});

describe('when a plain line shows', () => {
  // The rule book gains plain lines when the owner approves a case, so these tests start from a copy without any.
  const BOOK = RULES.map(({ inShort: _approved, ...r }: PlainRule) => r);
  const all = Object.fromEntries(c.rules.map((id) => [id, `Line for ${id}`]));
  const withLines = (ids: string[]) => BOOK.map((r) => (ids.includes(r.id) ? { ...r, inShort: `Approved ${r.id}` } : r));
  const id = c.rules[1];
  it('shows nothing unless every rule the case offers has a line', () => {
    expect(plainLine(c, id, BOOK, {})).toBeNull();
    expect(plainLine(c, id, withLines(c.rules.slice(1)), {})).toBeNull();
    const partial = { ...all }; delete partial[c.rules[3]];
    expect(plainLine(c, id, BOOK, partial)).toBeNull();
  });
  it('shows the approved line when all have one', () => {
    expect(plainLine(c, id, withLines(c.rules), {})).toEqual({ line: `Approved ${id}`, draft: false });
  });
  it('shows drafts only when they are supplied, and says they are drafts', () => {
    expect(plainLine(c, id, BOOK, all)).toEqual({ line: `Line for ${id}`, draft: true });
    expect(plainLine(c, id, withLines(c.rules.slice(0, 2)), all)).toEqual({ line: `Line for ${id}`, draft: true });
  });
  it('shows nothing for a rule the case does not offer', () => {
    expect(plainLine(c, 'rbi-vcip', withLines(BOOK.map((r) => r.id)), {})).toBeNull();
  });
});
