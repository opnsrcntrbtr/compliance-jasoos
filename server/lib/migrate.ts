// One-time move of pre-v0.6 codenames to the Hinglish word lists, across every key that holds a codename.
// Idempotent and locked: the first request after deploy runs it; later requests skip it with one GET.
import { pipeline } from './redis.js';
import { migrateCodename } from './shared/codename.js';

const FLAG = 'migrated:codenames-v2';
let done = false;

export async function ensureMigrated(f: typeof fetch): Promise<void> {
  if (done) return;
  const [flag] = await pipeline([['GET', FLAG]], f);
  if (flag) { done = true; return; }
  const [lock] = await pipeline([['SET', 'migrate:lock', '1', 'NX', 'EX', 120]], f);
  if (lock !== 'OK') return;
  const [keys] = await pipeline([['KEYS', '*']], f);
  const all = (keys as string[]) ?? [];
  const cmds: (string | number)[][] = [];
  const rename = (key: string, prefix: string) => {
    const name = key.slice(prefix.length);
    const next = migrateCodename(name);
    if (next !== name) cmds.push(['RENAME', key, `${prefix}${next}`]);
  };
  for (const key of all) {
    if (key.startsWith('lb:')) {
      const [flat] = await pipeline([['ZRANGE', key, 0, -1, 'WITHSCORES']], f);
      const a = (flat as string[]) ?? [];
      for (let i = 0; i < a.length; i += 2) {
        const next = migrateCodename(a[i]);
        if (next !== a[i]) cmds.push(['ZREM', key, a[i]], ['ZADD', key, 'GT', Number(a[i + 1]), next]);
      }
    } else if ((key.startsWith('clean:') || /^league:[\w-]{8}:m$/.test(key))) {
      const [members] = await pipeline([['SMEMBERS', key]], f);
      for (const m of (members as string[]) ?? []) {
        const next = migrateCodename(m);
        if (next !== m) cmds.push(['SREM', key, m], ['SADD', key, next]);
      }
    } else if (key.startsWith('best:')) rename(key, 'best:');
    else if (key.startsWith('cleanby:')) rename(key, 'cleanby:');
    else if (key.startsWith('alias:')) rename(key, 'alias:');
    else if (key.startsWith('bestw:')) { const m = /^(bestw:[^:]+:)(.*)$/.exec(key); if (m) rename(key, m[1]); }
    else if (key.startsWith('user:')) {
      const [code] = await pipeline([['HGET', key, 'codename']], f);
      if (typeof code === 'string' && migrateCodename(code) !== code) cmds.push(['HSET', key, 'codename', migrateCodename(code)]);
    }
  }
  for (let i = 0; i < cmds.length; i += 200) await pipeline(cmds.slice(i, i + 200), f);
  await pipeline([['SET', FLAG, new Date().toISOString()], ['DEL', 'migrate:lock']], f);
  done = true;
}

/** Testing hook. */
export function resetMigrationCache(): void { done = false; }
