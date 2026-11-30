// Writes the list of built scripts and styles into the service worker, so every screen opens offline even
// though screens are now downloaded only when first needed.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const LIST = 'const ASSETS = [];';
const NAME = /const CACHE = '(cd-v[\d.]+)';/;

export function withPrecache(sw: string, files: string[]): string {
  if (!sw.includes(LIST) || !NAME.test(sw)) throw new Error('sw.js no longer has the cache name and asset list to fill in');
  const list = [...files].sort();
  const stamp = createHash('sha256').update(list.join()).digest('hex').slice(0, 8);
  return sw.replace(NAME, `const CACHE = '$1-${stamp}';`).replace(LIST, `const ASSETS = ${JSON.stringify(list)};`);
}

export function precachePlugin(): Plugin {
  let files: string[] = [];
  let outDir = 'dist';
  return {
    name: 'precache-assets',
    apply: 'build',
    configResolved(config) { outDir = config.build.outDir; },
    // The evaluation page's own script is not part of the game.
    generateBundle(_options, bundle) { files = Object.keys(bundle).filter((f) => /^assets\/.*\.(js|css)$/.test(f) && !/^assets\/evals-/.test(f)); },
    closeBundle() {
      const path = join(outDir, 'sw.js');
      writeFileSync(path, withPrecache(readFileSync(path, 'utf8'), files));
    },
  };
}
