// In-memory stand-in for the Upstash REST pipeline, covering the commands the API uses.
export const kv = new Map<string, unknown>();
export function resetKv(): void { kv.clear(); }

export function redisReply(cmds: string[][]): { result?: unknown; error?: string }[] {
  return cmds.map(([op, key, ...a]) => {
    switch (op) {
      case 'INCR': { const n = Number(kv.get(key) ?? 0) + 1; kv.set(key, n); return { result: n }; }
      case 'EXPIRE': return { result: 1 };
      case 'SET': if (a.includes('NX') && kv.has(key)) return { result: null }; kv.set(key, a[0]); return { result: 'OK' };
      case 'KEYS': return { result: [...kv.keys()] };
      case 'RENAME': { if (!kv.has(key)) return { error: 'ERR no such key' }; kv.set(a[0], kv.get(key)); kv.delete(key); return { result: 'OK' }; }
      case 'GET': { const v = kv.get(key); return { result: typeof v === 'string' || typeof v === 'number' ? String(v) : null }; }
      case 'GETDEL': { const v = kv.get(key); kv.delete(key); return { result: typeof v === 'string' ? v : null }; }
      case 'DEL': { let n = 0; for (const k of [key, ...a]) if (kv.delete(k)) n++; return { result: n }; }
      case 'EXISTS': return { result: kv.has(key) ? 1 : 0 };
    }
    if (op.startsWith('H')) {
      const h = (kv.get(key) as Map<string, string>) ?? new Map<string, string>();
      if (op === 'HGET') return { result: h.get(a[0]) ?? null };
      if (op === 'HMGET') return { result: a.map((f) => h.get(f) ?? null) };
      if (op === 'HSET') { for (let i = 0; i < a.length; i += 2) h.set(a[i], a[i + 1]); kv.set(key, h); return { result: 1 }; }
      if (op === 'HVALS') return { result: [...h.values()] };
      if (op === 'HGETALL') return { result: [...h.entries()].flat() };
    }
    if (op.startsWith('S')) {
      const st = (kv.get(key) as Set<string>) ?? new Set<string>();
      if (op === 'SADD') { a.forEach((m) => st.add(m)); kv.set(key, st); return { result: 1 }; }
      if (op === 'SREM') { a.forEach((m) => st.delete(m)); kv.set(key, st); return { result: 1 }; }
      if (op === 'SISMEMBER') return { result: st.has(a[0]) ? 1 : 0 };
      if (op === 'SMISMEMBER') return { result: a.map((m) => (st.has(m) ? 1 : 0)) };
      if (op === 'SCARD') return { result: st.size };
      if (op === 'SMEMBERS') return { result: [...st] };
    }
    const z = (kv.get(key) as Map<string, number>) ?? new Map<string, number>();
    const sorted = () => [...z.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
    if (op === 'ZADD') { const gt = a[0] === 'GT'; const [sc, m] = gt ? [a[1], a[2]] : [a[0], a[1]]; if (!gt || !z.has(m) || Number(sc) > z.get(m)!) z.set(m, Number(sc)); kv.set(key, z); return { result: 1 }; }
    if (op === 'ZREM') { a.forEach((m) => z.delete(m)); kv.set(key, z); return { result: 1 }; }
    if (op === 'ZREVRANK') { const i = sorted().findIndex(([m]) => m === a[0]); return { result: i < 0 ? null : i }; }
    if (op === 'ZSCORE') return { result: z.has(a[0]) ? String(z.get(a[0])) : null };
    if (op === 'ZCARD') return { result: z.size };
    if (op === 'ZRANGE') { const end = Number(a[1]) < 0 ? undefined : Number(a[1]) + 1; return { result: sorted().slice(Number(a[0]), end).flatMap(([m, s]) => [m, String(s)]) }; }
    return { error: `unsupported ${op}` };
  });
}

export interface MockRes { code: number; body: unknown; headers: Record<string, string | string[]>; status(c: number): MockRes; setHeader(k: string, v: string | string[]): MockRes; json(b: unknown): void; end(): void }
export function mockRes(): MockRes {
  const r: MockRes = { code: 0, body: undefined, headers: {},
    status(c) { r.code = c; return r; }, setHeader(k, v) { r.headers[k] = v; return r; }, json(b) { r.body = b; }, end() {} };
  return r;
}
