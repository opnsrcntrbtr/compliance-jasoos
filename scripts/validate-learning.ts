// Checks the practice material before a build. Drafts are checked too: a broken draft fails early.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import type { Case } from '../src/engine/types.ts';
import type { CasePack, PlainRule } from '../src/learning/types.ts';
import { inShortProblems, packProblems } from '../src/learning/check.ts';
import { fingerprint, warnings, type Approvals } from './lib/learning.ts';

const read = <T,>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const rules = read<PlainRule[]>('rules/rules.json');
const cases = readdirSync('cases').filter((f) => f.endsWith('.json')).sort().map((f) => read<Case>(`cases/${f}`));
const errors: string[] = [];

errors.push(...inShortProblems(read('learning/rules-in-short.json'), rules).map((e) => `learning/rules-in-short.json: ${e}`));
// Plain lines already approved into the rule book are held to the same limits.
errors.push(...inShortProblems(Object.fromEntries(rules.filter((r) => r.inShort !== undefined).map((r) => [r.id, r.inShort!])), rules).map((e) => `rules/rules.json inShort: ${e}`));

const files = existsSync('learning/cases') ? readdirSync('learning/cases').filter((f) => f.endsWith('.json')).sort() : [];
const packs = new Map<string, CasePack>();
for (const file of files) {
  const pack = read<CasePack>(`learning/cases/${file}`);
  if (file !== `${pack.caseId}.json`) errors.push(`learning/cases/${file}: the file name must be the case id`);
  packs.set(pack.caseId, pack);
  errors.push(...packProblems(pack, cases, rules).map((e) => `learning/cases/${file}: ${e}`));
}

const approvals = read<Approvals>('learning/approvals.json');
for (const id of Object.keys(approvals)) {
  const c = cases.find((x) => x.id === id);
  if (!c || !packs.has(id)) errors.push(`learning/approvals.json: ${id} is approved but has no case or practice file`);
  // The one hard block: nothing new may be approved for a case whose own rule is being re-checked.
  else if (rules.find((r) => r.id === c.solution.rule)?.notice) errors.push(`learning/approvals.json: ${id} cannot be approved while its rule carries a re-check notice`);
}

if (errors.length) { console.error(`Practice material failed (${errors.length}):\n- ${errors.join('\n- ')}`); process.exit(1); }
// Approved material that has changed since review stays live; say so loudly.
const current = Object.fromEntries(Object.keys(approvals).map((id) => {
  const c = cases.find((x) => x.id === id)!;
  return [id, fingerprint(packs.get(id)!, c, read('learning/rules-in-short.json'), rules)];
}));
for (const w of warnings(approvals, current)) console.warn(`WARNING ${w}`);
console.log(`Practice material passed: ${packs.size} case file(s), ${Object.keys(approvals).length} approved.`);
