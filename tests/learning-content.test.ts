import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CASES, RULES } from '../src/content';
import { packProblems } from '../src/learning/check';
import type { CasePack } from '../src/learning/types';

// The drafted material itself. Checks cannot say an answer is right; they can stop a player guessing by position.
const packs: CasePack[] = existsSync('learning/cases') ? readdirSync('learning/cases').filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(`learning/cases/${f}`, 'utf8'))) : [];

describe('drafted practice material', () => {
  it.each(packs.map((p) => [p.caseId, p] as const))('%s passes the checks', (_id, pack) => {
    expect(packProblems(pack, CASES, RULES)).toEqual([]);
  });
  it('does not keep the right answer in one place', () => {
    const questions = packs.flatMap((p) => [...p.recall, p.scenario]);
    if (questions.length < 4) return;
    const at = questions.map((q) => q.options.findIndex((o) => o.right));
    expect(new Set(at).size).toBeGreaterThanOrEqual(3);
    for (const place of new Set(at)) expect(at.filter((x) => x === place).length).toBeLessThanOrEqual(Math.ceil(at.length / 2));
  });
  it('does not keep the two fixes in the same two places', () => {
    if (packs.length < 2) return;
    expect(new Set(packs.map((p) => p.fixes.map((f) => (f.fixes ? 'y' : 'n')).join(''))).size).toBeGreaterThan(1);
  });
});
