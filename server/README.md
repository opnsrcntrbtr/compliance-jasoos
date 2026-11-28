# Leaderboard API

Vercel Functions (Node) plus Upstash Redis (free tier). Endpoints:

- `POST /api/score` with `{ v: 1, codename, caseId, score, found, attempts }`. The case is replayed with `lib/shared/engine.ts` (a copy of the game's engine made by `npm run sync:server`); a score that the log does not produce is refused.
- `GET /api/leaderboard?board=total|<caseId>&limit=50`
- `GET /api/health`

Env vars (set by the Upstash integration): `KV_REST_API_URL`, `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`).

Stored: codenames (from the game's word lists only), best score per case, totals, and a per-IP per-minute counter that expires after two minutes. No names, emails or free text.
