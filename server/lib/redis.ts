// Minimal Upstash Redis REST client (no dependencies). Env vars are injected by the Vercel Marketplace integration.
declare const process: { env: Record<string, string | undefined> };
export type Cmd = (string | number)[];

export function redisConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

export async function pipeline(cmds: Cmd[], fetchImpl: typeof fetch = fetch): Promise<unknown[]> {
  const cfg = redisConfig();
  if (!cfg) throw new Error('storage not configured');
  const res = await fetchImpl(`${cfg.url}/pipeline`, {
    method: 'POST',
    headers: { authorization: `Bearer ${cfg.token}`, 'content-type': 'application/json' },
    body: JSON.stringify(cmds.map((c) => c.map(String))),
  });
  if (!res.ok) throw new Error(`storage error ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  const bad = out.find((r) => r.error);
  if (bad) throw new Error(`storage error: ${bad.error}`);
  return out.map((r) => r.result);
}
