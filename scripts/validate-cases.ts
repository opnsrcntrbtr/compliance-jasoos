// Checks every case file before a build: ids resolve, rules exist and cite a source,
// and every case can be solved with written answers alone (no model needed).
import { readFileSync, readdirSync } from 'node:fs';
import type { Case, Rule } from '../src/engine/types.ts';
import { isOfficialUrl } from './official-url.ts';

const rules: Rule[] = JSON.parse(readFileSync('rules/rules.json', 'utf8'));
const ruleIds = new Set(rules.map((r) => r.id));
const errors: string[] = [];
const err = (where: string, msg: string) => errors.push(`${where}: ${msg}`);

for (const r of rules) {
  if (!isOfficialUrl(r.url)) err(`rule ${r.id}`, 'url must be https on an official host (put commentary in `secondary`)');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.checkedOn)) err(`rule ${r.id}`, 'checkedOn must be YYYY-MM-DD');
  if (!r.inForce) err(`rule ${r.id}`, 'inForce is required');
}

const files = readdirSync('cases').filter((f) => f.endsWith('.json')).sort();
const numbers = new Set<number>();
for (const file of files) {
  const c: Case = JSON.parse(readFileSync(`cases/${file}`, 'utf8'));
  const at = `cases/${file}`;
  if (numbers.has(c.number)) err(at, `duplicate case number ${c.number}`);
  numbers.add(c.number);
  const factIds = new Set(c.facts.map((f) => f.id));
  if (factIds.size !== c.facts.length) err(at, 'duplicate fact ids');
  for (const f of c.facts) if (!f.triggers.length) err(at, `fact ${f.id} has no triggers`);
  for (const id of c.exhibits) if (!factIds.has(id)) err(at, `exhibit ${id} is not a fact`);

  const reachable = new Set(c.exhibits);
  for (const w of c.witnesses) {
    for (const id of w.facts) if (!factIds.has(id)) err(at, `witness ${w.id} knows unknown fact ${id}`);
    for (const line of w.script) {
      for (const id of line.reveals) {
        if (!w.facts.includes(id)) err(at, `witness ${w.id} script reveals ${id}, which the witness does not know`);
        reachable.add(id);
      }
    }
    if (w.script.length < 2) err(at, `witness ${w.id} needs at least 2 scripted questions`);
  }
  for (const f of c.facts) if (!reachable.has(f.id)) err(at, `fact ${f.id} cannot be found with written answers`);

  const s = c.solution;
  if (!c.suspects.some((x) => x.id === s.culprit)) err(at, `culprit ${s.culprit} is not a suspect`);
  for (const id of [s.rule, ...(s.altRules ?? []), ...c.rules]) if (!ruleIds.has(id)) err(at, `rule ${id} is not in the rule book`);
  if (!c.rules.includes(s.rule)) err(at, 'the solution rule must be offered in the accusation');
  if (c.rules.length < 3) err(at, 'offer at least 3 rules so the choice is real');
  // Every wrong choice must explain itself.
  for (const x of c.suspects) if (x.id !== s.culprit && !x.why) err(at, `wrong suspect ${x.id} needs why`);
  for (const id of c.rules) if (id !== s.rule && !s.altRules?.includes(id) && !c.ruleWhy?.[id]) err(at, `wrong rule ${id} needs ruleWhy`);
  const reflect = c.debrief.reflect ?? [];
  if (reflect.length !== 3 || !reflect.some((o) => o.fits) || !reflect.some((o) => !o.fits)) err(at, 'debrief.reflect needs 3 options, with at least one that fits and one that does not');
  const proofReachable = s.proof.filter((id) => reachable.has(id)).length;
  if (proofReachable < s.minProof) err(at, `only ${proofReachable} proof facts are reachable; ${s.minProof} needed`);
  for (const id of s.proof) if (!factIds.has(id)) err(at, `proof ${id} is not a fact`);
}

if (errors.length) { console.error(`Case validation failed (${errors.length}):\n- ${errors.join('\n- ')}`); process.exit(1); }
console.log(`Case validation passed: ${files.length} cases, ${rules.length} rules.`);
