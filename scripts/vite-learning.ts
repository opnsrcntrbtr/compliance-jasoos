// `virtual:learning`: the practice material the game is built with.
// A normal build gets approved packs only; drafts are left out of the bundle, not hidden in it.
// LEARNING_DRAFTS=1 (local review only) includes drafts, marked as drafts. LEARNING_DIR points at another folder (tests, sample material).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import type { CasePack, LearningBundle } from '../src/learning/types';

const readJson = <T,>(path: string, fallback: T): T => (existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : fallback);
const packFiles = (dir: string): string[] => (existsSync(join(dir, 'cases')) ? readdirSync(join(dir, 'cases')).filter((f) => f.endsWith('.json')).sort().map((f) => join(dir, 'cases', f)) : []);

export function loadBundle(dir: string, drafts: boolean): LearningBundle {
  const approvals = readJson<Record<string, unknown>>(join(dir, 'approvals.json'), {});
  const packs: LearningBundle['packs'] = {};
  for (const file of packFiles(dir)) {
    const pack = readJson<CasePack | null>(file, null);
    if (!pack) continue;
    const approved = Object.hasOwn(approvals, pack.caseId);
    if (approved || drafts) packs[pack.caseId] = { ...pack, draft: !approved };
  }
  return { packs, draftLines: drafts ? readJson<Record<string, string>>(join(dir, 'rules-in-short.json'), {}) : {} };
}

export function learningPlugin(): Plugin {
  const ID = 'virtual:learning', RESOLVED = `\0${ID}`;
  const dir = resolve(process.env.LEARNING_DIR ?? 'learning');
  const drafts = process.env.LEARNING_DRAFTS === '1';
  return {
    name: 'learning-material',
    resolveId: (id) => (id === ID ? RESOLVED : undefined),
    load(id) {
      if (id !== RESOLVED) return undefined;
      for (const file of [...packFiles(dir), join(dir, 'approvals.json'), join(dir, 'rules-in-short.json')]) if (existsSync(file)) this.addWatchFile(file);
      return `export default ${JSON.stringify(loadBundle(dir, drafts))};`;
    },
  };
}
