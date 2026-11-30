// Writes one review sheet per drafted case, and one for the guide's wording: npm run learning:review
import { mkdirSync, writeFileSync } from 'node:fs';
import { guideSheet, loadProject, reviewSheet } from './lib/learning.ts';

const p = loadProject();
mkdirSync('docs/learning-review', { recursive: true });
writeFileSync('docs/learning-review/guide.md', guideSheet());
for (const pack of p.packs) {
  const c = p.cases.find((x) => x.id === pack.caseId);
  if (c) writeFileSync(`docs/learning-review/${c.id}.md`, reviewSheet(pack, c, p.rules, p.lines));
}
console.log(`Wrote docs/learning-review/: guide.md and ${p.packs.length} case sheet(s).`);
