// Owner only. Agents and loops must not run this.
// Approves one case's practice material after you have read its review sheet: npm run learning:approve -- <case-id>
import { approveFiles } from './lib/learning.ts';

const id = process.argv[2];
if (!id || id.startsWith('-')) {
  console.log('Owner only. Agents and loops must not run this.\nUsage: npm run learning:approve -- <case-id>\nRead docs/learning-review/<case-id>.md first (npm run learning:review).');
  process.exit(id ? 0 : 1);
}
try {
  const now = new Date();
  approveFiles('.', id, `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`);
  console.log(`Approved ${id}. rules/rules.json and learning/approvals.json were updated: check the diff, then commit.`);
} catch (e) {
  console.error(`Not approved: ${(e as Error).message}`);
  process.exit(1);
}
