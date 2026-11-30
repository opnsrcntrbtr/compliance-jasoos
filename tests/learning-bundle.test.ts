import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CASES, RULES } from '../src/content';
import { inShortProblems, packProblems } from '../src/learning/check';
import { loadBundle } from '../scripts/vite-learning';

const FIXTURES = 'tests/fixtures/learning';
const read = (p: string) => JSON.parse(readFileSync(join(FIXTURES, p), 'utf8'));
const copy = () => { const dir = mkdtempSync(join(tmpdir(), 'bundle-')); cpSync(FIXTURES, dir, { recursive: true }); return dir; };

describe('sample material', () => {
  it.each(['guaranteed-return-bot', 'consent-shortcut'])('%s passes the checks', (id) => {
    expect(packProblems(read(`cases/${id}.json`), CASES, RULES)).toEqual([]);
  });
  it('has a plain line for every rule those cases offer', () => {
    const lines = read('rules-in-short.json');
    expect(inShortProblems(lines, RULES)).toEqual([]);
    for (const c of CASES.filter((x) => ['guaranteed-return-bot', 'consent-shortcut'].includes(x.id))) for (const id of c.rules) expect(lines[id]).toBeTruthy();
  });
});

describe('what the game is built with', () => {
  it('has nothing when nothing is approved', () => {
    expect(loadBundle(FIXTURES, false)).toEqual({ packs: {}, draftLines: {} });
  });
  it('has every draft, marked as a draft, in a drafts build', () => {
    const b = loadBundle(FIXTURES, true);
    expect(Object.keys(b.packs).sort()).toEqual(['consent-shortcut', 'guaranteed-return-bot']);
    expect(Object.values(b.packs).every((p) => p.draft)).toBe(true);
    expect(Object.keys(b.draftLines).length).toBeGreaterThan(0);
  });
  it('has only the approved pack, not marked as a draft', () => {
    const dir = copy();
    writeFileSync(join(dir, 'approvals.json'), JSON.stringify({ 'consent-shortcut': { on: 'x', fingerprint: 'y' } }));
    const b = loadBundle(dir, false);
    expect(Object.keys(b.packs)).toEqual(['consent-shortcut']);
    expect(b.packs['consent-shortcut'].draft).toBe(false);
    expect(b.draftLines).toEqual({});
    expect(loadBundle(dir, true).packs['consent-shortcut'].draft).toBe(false);
  });
  it('leaves draft words out of a normal build altogether', () => {
    const dir = copy();
    const file = join(dir, 'cases/guaranteed-return-bot.json');
    writeFileSync(file, readFileSync(file, 'utf8').replace('Sample fix that deals with the cause', 'ZZDRAFTMARKER'));
    writeFileSync(join(dir, 'rules-in-short.json'), JSON.stringify({ 'certin-6-hours': 'ZZDRAFTLINE' }));
    expect(JSON.stringify(loadBundle(dir, false))).not.toMatch(/ZZDRAFT/);
    expect(JSON.stringify(loadBundle(dir, true))).toMatch(/ZZDRAFTMARKER.*ZZDRAFTLINE/s);
  });
  it('is empty when there is no material at all', () => {
    expect(loadBundle(mkdtempSync(join(tmpdir(), 'empty-')), true)).toEqual({ packs: {}, draftLines: {} });
  });
});
