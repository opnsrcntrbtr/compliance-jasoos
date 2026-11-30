// Approval of practice material, and the review sheets the owner reads first.
// Runs under Node's type stripping, so runtime imports carry their .ts extension.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Case } from '../../src/engine/types.ts';
import type { CasePack, PlainRule, Question } from '../../src/learning/types.ts';
import { inShortProblems, packProblems } from '../../src/learning/check.ts';
import { GUIDE_NAME, MENU_LINES, MOMENT_LINES, NEXT_LINES, SCREEN_LINES, welcomeActions } from '../../src/learning/guide.ts';
import { AI_NOTE, HOW_TO_PLAY } from '../../src/learning/how-to-play.ts';

export interface Approvals { [caseId: string]: { on: string; fingerprint: string } }
type Lines = Record<string, string>;

/** The plain line a rule would carry: the draft if there is one, else the line already in the rule book. */
const lineFor = (rule: PlainRule, lines: Lines): string | undefined => lines[rule.id] ?? rule.inShort;
const offered = (c: Case, rules: PlainRule[]): PlainRule[] => c.rules.map((id) => rules.find((r) => r.id === id)!).filter(Boolean);

const stable = (v: unknown): string => JSON.stringify(v, (_k, x) =>
  x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x);

/** A fingerprint of everything the owner reviews for a case: the material and what it relies on. */
export function fingerprint(pack: CasePack, c: Case, lines: Lines, rules: PlainRule[]): string {
  const relied = offered(c, rules).map((r) => ({ id: r.id, line: lineFor(r, lines), summary: r.summary, title: r.title, url: r.url, inForce: r.inForce, notice: r.notice }));
  const main = rules.find((r) => r.id === c.solution.rule);
  return createHash('sha256').update(stable({ pack, relied, main: main?.summary, facts: c.facts, debrief: c.debrief })).digest('hex');
}

export interface ApproveInput { pack: CasePack; c: Case; rules: PlainRule[]; lines: Lines; approvals: Approvals; on: string }

/** Pure: returns the new rule book and approvals, or throws with the reason. */
export function approve(caseId: string, { pack, c, rules, lines, approvals, on }: ApproveInput): { rules: PlainRule[]; approvals: Approvals } {
  if (pack.caseId !== caseId || c.id !== caseId) throw new Error(`the practice file does not match the case “${caseId}”`);
  if (rules.find((r) => r.id === c.solution.rule)?.notice) throw new Error(`${caseId} cannot be approved while its rule carries a re-check notice`);
  const missing = offered(c, rules).filter((r) => !lineFor(r, lines)).map((r) => r.id);
  if (missing.length) throw new Error(`every rule the case offers needs a plain line; missing: ${missing.join(', ')}`);
  const own = Object.fromEntries(c.rules.filter((id) => lines[id] !== undefined).map((id) => [id, lines[id]]));
  const problems = [...packProblems(pack, [c], rules), ...inShortProblems(own, rules)];
  if (problems.length) throw new Error(problems.join('; '));
  return {
    rules: rules.map((r) => (own[r.id] === undefined ? { ...r } : { ...r, inShort: own[r.id] })),
    approvals: { ...approvals, [caseId]: { on, fingerprint: fingerprint(pack, c, lines, rules) } },
  };
}

/** Approved material that has changed since the owner reviewed it. It stays live; the owner chose a warning. */
export function warnings(approvals: Approvals, current: Record<string, string>): string[] {
  return Object.entries(approvals).filter(([id, a]) => current[id] !== a.fingerprint)
    .map(([id]) => `${id}: something reviewed has changed since it was approved. The material is still live; review it again.`);
}

// ---------- files ----------
const readJson = <T,>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const writeJson = (path: string, value: unknown) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);

export function loadProject(root = '.') {
  return {
    rules: readJson<PlainRule[]>(join(root, 'rules/rules.json')),
    cases: readdirSync(join(root, 'cases')).filter((f) => f.endsWith('.json')).sort().map((f) => readJson<Case>(join(root, 'cases', f))),
    packs: readdirSync(join(root, 'learning/cases')).filter((f) => f.endsWith('.json')).sort().map((f) => readJson<CasePack>(join(root, 'learning/cases', f))),
    lines: readJson<Lines>(join(root, 'learning/rules-in-short.json')),
    approvals: readJson<Approvals>(join(root, 'learning/approvals.json')),
  };
}

/** Approve one case and write the two files only the owner's command may change. */
export function approveFiles(root: string, caseId: string, on: string): void {
  const p = loadProject(root);
  const c = p.cases.find((x) => x.id === caseId);
  const pack = p.packs.find((x) => x.caseId === caseId);
  if (!c || !pack) throw new Error(`no case or practice file for “${caseId}”`);
  const out = approve(caseId, { pack, c, rules: p.rules, lines: p.lines, approvals: p.approvals, on });
  writeJson(join(root, 'rules/rules.json'), out.rules);
  writeJson(join(root, 'learning/approvals.json'), out.approvals);
}

// ---------- review sheets ----------
const quote = (t: string) => `> ${t}`;
const asked = (q: Question, heading: string) => [`### ${heading}: ${q.q}`, '', ...q.options.map((o) => `- ${o.right ? '**[RIGHT]**' : '[wrong]'} ${o.text}\n  - Reason shown: ${o.why}`), ''];

export function reviewSheet(pack: CasePack, c: Case, rules: PlainRule[], lines: Lines): string {
  const main = rules.find((r) => r.id === c.solution.rule)!;
  const fact = (id: string) => c.facts.find((f) => f.id === id);
  const part = (id: string) => pack.link?.parts.find((p) => p.id === id);
  const ruleBlock = (r: PlainRule) => [`### ${r.short}${r.id === main.id ? ' (this case’s rule)' : ''}`, '',
    `- **New plain line:** ${lineFor(r, lines) ?? '_none drafted_'}`, '- **Fuller summary now in the rule book:**', '', quote(r.summary), '',
    `- Source: ${r.url}`, `- ${r.inForce}; checked ${r.checkedOn}`, ...(r.notice ? [`- **Re-check notice:** ${r.notice}`] : []), ''];
  return [
    `# Review: case ${c.number}, ${c.title}`, '',
    'Nothing here is in the game until you run the command at the end. Check each new line and answer against the rule text and its source. This is not a legal opinion.', '',
    ...(main.notice ? ['**This case cannot be approved yet: its rule carries a re-check notice.**', ''] : []),
    '## Plain lines for every rule this case offers', '', ...offered(c, rules).flatMap(ruleBlock),
    '## Linking', '',
    ...(pack.link ? [
      'Parts (the quoted words must say what the label says):', '', ...pack.link.parts.map((p) => `- **${p.label}** stands for “${p.span}”`), '',
      ...pack.link.cards.flatMap((x) => [`### Card: ${fact(x.factId)?.title}`, '', quote(fact(x.factId)?.text ?? ''), '', `- Accepted answer: **${x.answer === 'none' ? 'None of these' : part(x.answer)?.label}**`, `- Reason shown: ${x.why}`, '']),
    ] : ['This case has no linking step: it could not be made fair.', '']),
    '## Fixes', '', ...pack.fixes.map((f) => `- ${f.fixes ? '**[FIXES THE CAUSE]**' : '[does not]'} ${f.text}\n  - Reason shown: ${f.why}`), '',
    '## Review questions', '', ...asked(pack.recall[0], 'Day 1'), '### New situation', '', quote(pack.scenario.story), '', ...asked(pack.scenario, 'A week later'), `What it shares with the case: ${pack.scenario.same}`, '',
    ...asked(pack.recall[1], 'Two weeks after that'),
    '**Names:** if the new situation names a firm or person, it must be coined (CLAUDE.md rule 5). Search each name before approving.', '',
    '## The case facts these rely on', '', ...c.facts.map((f) => `- **${f.title}:** ${f.text}`), '', `Case lesson: ${c.debrief.lesson}`, '',
    '## Approve', '', '```', `npm run learning:approve -- ${c.id}`, '```', '',
  ].join('\n');
}

export function guideSheet(): string {
  const list = (title: string, o: Record<string, string>) => [`## ${title}`, '', ...Object.entries(o).map(([k, v]) => `- \`${k}\`: ${v}`), ''];
  return [`# Review: what ${GUIDE_NAME} says`, '', 'The guide needs no approval step, so check this wording before publishing.', '',
    ...list('Moments', MOMENT_LINES), ...list('What do I do now?', NEXT_LINES), ...list('What is this screen?', SCREEN_LINES), ...list('Menu', MENU_LINES),
    ...list('Optional AI help: what the model is told, and the written lines shown instead (`only` is also the refusal)', HOW_TO_PLAY),
    `Label on AI answers: ${AI_NOTE}`, '',
    'The model also gets the screen line, the next-step lines and the answering rules in `src/ai/guide-nano.ts`. It gets no case, suspect or rule text.', '',
    `Welcome buttons: ${welcomeActions(() => {}, () => {}).map((a) => a.label).join(' / ')}`, ''].join('\n');
}
