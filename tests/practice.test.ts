import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CASES } from '../src/content';
import { fixesResult, linkResult, usablePack } from '../src/learning/check';
import type { CasePack, LearningBundle } from '../src/learning/types';

const c = CASES[0];
const sample = (): CasePack & { draft: boolean } => ({ ...JSON.parse(readFileSync(`tests/fixtures/learning/cases/${c.id}.json`, 'utf8')), draft: true });
const bundle = (pack?: unknown): LearningBundle => ({ packs: pack ? { [c.id]: pack as never } : {}, draftLines: {} });

describe('which practice a case can offer', () => {
  it('offers the pack when everything it points at exists', () => {
    expect(usablePack(c, bundle(sample()))?.caseId).toBe(c.id);
    expect(usablePack(c, bundle({ ...sample(), link: null }))).toBeTruthy();
  });
  it('offers nothing without a pack', () => {
    expect(usablePack(c, bundle())).toBeNull();
  });
  it.each<[string, (p: CasePack) => unknown]>([
    ['a card whose fact has gone', (p) => { p.link!.cards[0].factId = 'ghost'; return p; }],
    ['an answer whose part has gone', (p) => { p.link!.cards[0].answer = 'ghost'; return p; }],
    ['no fixes', (p) => ({ ...p, fixes: undefined })],
    ['one recall question', (p) => ({ ...p, recall: [p.recall[0]] })],
    ['no new situation', (p) => ({ ...p, scenario: null })],
    ['a damaged shape', () => ({ caseId: c.id, link: 5 })],
  ])('offers nothing for %s, without throwing', (_n, damage) => {
    expect(usablePack(c, bundle(damage(sample())))).toBeNull();
  });
});

describe('choosing fixes', () => {
  it('says, for every option, whether it was picked, whether it fixes the cause, and why', () => {
    const { fixes } = sample();
    expect(fixesResult(fixes, ['a', 'c'])).toEqual(fixes.map((f) => ({ id: f.id, picked: f.id === 'a' || f.id === 'c', fixes: f.fixes, why: f.why })));
  });
});

describe('linking the proof to the rule', () => {
  const cards = sample().link!.cards; // chat-log → output, vendor-contract → bought, no-review → none
  it('marks a card right only when the pick is exactly the accepted one, including "none"', () => {
    const r = linkResult(cards, { 'chat-log': 'output', 'vendor-contract': 'output', 'no-review': 'none' });
    expect(r.map((x) => x.ok)).toEqual([true, false, true]);
    expect(r[1]).toEqual({ factId: 'vendor-contract', picked: 'output', answer: 'bought', ok: false, why: cards[1].why });
  });
  it('treats a card with no pick as not matched', () => {
    expect(linkResult(cards, {}).every((x) => !x.ok && x.picked === '')).toBe(true);
  });
});
