import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CASES, RULES } from '../src/content';
import { approve, approveFiles, fingerprint, guideSheet, reviewSheet, warnings } from '../scripts/lib/learning';
import type { CasePack, PlainRule } from '../src/learning/types';

const c = CASES[0];
const q = (id: string) => ({ id, q: 'Who answers for what the assistant says?', options: [
  { text: 'The firm that shows the answer', right: true, why: 'The firm put it in front of its customer.' },
  { text: 'The company that supplied the model', right: false, why: 'Buying the model does not move the duty.' },
] });
const pack: CasePack = {
  caseId: c.id,
  link: {
    parts: [{ id: 'output', label: 'Answers for what the tool puts out', span: 'for the output of those tools' }, { id: 'bought', label: 'Applies to bought tools too', span: 'built in-house or bought from a third party' }],
    cards: [{ factId: 'chat-log', answer: 'output', why: 'This is what the tool put out.' }, { factId: 'vendor-contract', answer: 'bought', why: 'The model came from a vendor.' }],
  },
  fixes: [
    { id: 'a', text: 'Keep the claims filter on', fixes: true, why: 'It stops the claim.' },
    { id: 'b', text: 'Get compliance sign-off before launch', fixes: true, why: 'Someone checks first.' },
    { id: 'c', text: 'Add a banner under the chat', fixes: false, why: 'The answer still appears.' },
    { id: 'd', text: 'Change model vendor', fixes: false, why: 'The same settings could be chosen.' },
  ],
  recall: [q('r1'), q('r2')],
  scenario: { ...q('s1'), story: 'A lender buys a chat tool, and it tells a customer something untrue.', same: 'The firm showed the answer.' },
};
const lines = Object.fromEntries(c.rules.map((id) => [id, 'A short plain line.']));
// The rule book gains plain lines on approval, so these tests start from a copy without any.
const bare = (all: PlainRule[]) => all.map(({ inShort: _approved, ...r }) => r);
const rules: PlainRule[] = bare(structuredClone(RULES));
const input = () => ({ pack, c, rules, lines, approvals: {}, on: '2026-12-01' });

describe('approval', () => {
  it('writes plain lines for every rule the case offers, and records a fingerprint', () => {
    const before = JSON.stringify(rules);
    const out = approve(c.id, input());
    for (const id of c.rules) expect(out.rules.find((r) => r.id === id)?.inShort).toBe('A short plain line.');
    for (const r of out.rules.filter((r) => !c.rules.includes(r.id))) expect(r.inShort).toBeUndefined();
    expect(bare(out.rules)).toEqual(rules);
    expect(out.approvals[c.id]).toEqual({ on: '2026-12-01', fingerprint: fingerprint(pack, c, lines, rules) });
    expect(JSON.stringify(rules)).toBe(before); // inputs are not changed
  });
  it('gives the same fingerprint before and after the lines are written into the rule book', () => {
    const out = approve(c.id, input());
    expect(fingerprint(pack, c, {}, out.rules)).toBe(out.approvals[c.id].fingerprint);
  });
  it('refuses a case whose own rule is under re-check', () => {
    const held = CASES.find((x) => x.id === 'borrowed-face')!;
    expect(() => approve(held.id, { ...input(), c: held, pack: { ...pack, caseId: held.id } })).toThrow(/re-check/);
  });
  it('refuses a pack with problems, a mismatched case, or a missing plain line', () => {
    expect(() => approve(c.id, { ...input(), pack: { ...pack, fixes: pack.fixes.slice(1) } })).toThrow(/fixes/);
    expect(() => approve('avatar-guru', input())).toThrow(/does not match/);
    const some = { ...lines }; delete some[c.rules[2]];
    expect(() => approve(c.id, { ...input(), lines: some })).toThrow(/plain line/);
  });
});

describe('fingerprint and warnings', () => {
  const base = fingerprint(pack, c, lines, rules);
  it('does not depend on key order', () => {
    const shuffled = JSON.parse(JSON.stringify(pack, Object.keys(pack).reverse().concat(['id', 'label', 'span', 'parts', 'cards', 'factId', 'answer', 'why', 'text', 'fixes', 'right', 'options', 'q', 'story', 'same']))) as CasePack;
    expect(fingerprint(shuffled, c, lines, rules)).toBe(base);
  });
  it('changes with a rule summary, a fact or the pack', () => {
    const edited = structuredClone(rules); edited.find((r) => r.id === c.solution.rule)!.summary += ' Changed.';
    expect(fingerprint(pack, c, lines, edited)).not.toBe(base);
    const facts = structuredClone(c); facts.facts[0].text += ' Changed.';
    expect(fingerprint(pack, facts, lines, rules)).not.toBe(base);
    expect(fingerprint({ ...pack, link: null }, c, lines, rules)).not.toBe(base);
  });
  it('names each approved case that has since changed', () => {
    expect(warnings({ [c.id]: { on: 'x', fingerprint: base } }, { [c.id]: base })).toEqual([]);
    expect(warnings({ [c.id]: { on: 'x', fingerprint: base } }, { [c.id]: 'other' })[0]).toContain(c.id);
  });
});

describe('approve command files (on a temporary copy)', () => {
  it('updates only the plain lines in the rule book, and the approvals file', () => {
    const root = mkdtempSync(join(tmpdir(), 'approve-'));
    mkdirSync(join(root, 'rules')); mkdirSync(join(root, 'learning/cases'), { recursive: true });
    cpSync('rules/rules.json', join(root, 'rules/rules.json')); cpSync('cases', join(root, 'cases'), { recursive: true });
    writeFileSync(join(root, 'learning/cases', `${c.id}.json`), JSON.stringify(pack));
    writeFileSync(join(root, 'learning/rules-in-short.json'), JSON.stringify(lines));
    writeFileSync(join(root, 'learning/approvals.json'), '{}\n');
    approveFiles(root, c.id, '2026-12-01');
    const after = readFileSync(join(root, 'rules/rules.json'), 'utf8');
    const book = (text: string) => JSON.stringify(bare(JSON.parse(text)), null, 2) + '\n';
    expect(book(after)).toBe(book(readFileSync('rules/rules.json', 'utf8')));
    expect(after).toBe(JSON.stringify(JSON.parse(after), null, 2) + '\n');
    expect(JSON.parse(readFileSync(join(root, 'learning/approvals.json'), 'utf8'))[c.id].on).toBe('2026-12-01');
  });
});

describe('review sheets', () => {
  const sheet = reviewSheet(pack, c, rules, lines);
  it('puts each answer beside what it relies on', () => {
    const main = rules.find((r) => r.id === c.solution.rule)!;
    for (const text of [main.summary, main.url, main.checkedOn, c.facts.find((f) => f.id === 'chat-log')!.text, 'for the output of those tools', 'A short plain line.', ...pack.fixes.map((f) => f.why), pack.scenario.story, 'learning:approve -- guaranteed-return-bot']) expect(sheet).toContain(text);
  });
  it('lists every guide line', () => {
    expect(guideSheet()).toContain('What would help?');
    expect(guideSheet()).toContain('Show me around');
  });
});
