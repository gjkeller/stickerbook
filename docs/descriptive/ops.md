---
summary: Deploy, env, domains, cost guardrails. PLANNED until first deploy.
read_when:
  - Deploying, configuring env, or anything billing-related
type: descriptive
status: planned
---

# ops

> Status: **live** (since 2026-07-05) except Google OAuth client (pending).

## Live infrastructure
- **Prod**: https://stickers.keller.cv (CNAME → cname.vercel-dns.com, DNS-only, in Cloudflare zone keller.cv) + stickerbook-flax.vercel.app. Vercel project `stickerbook`, team "Gabriel Keller's projects" (Hobby), root dir `apps/web`, Git-deploys from `main`.
- **DB**: Neon project "stickerbook" (renamed from blue-flower-41198126), pooled connection, pgvector installed, schema migrated.
- **R2**: bucket `stickerbook` on account `972fecc0c7c4d936cd484be2bb53f745`; lifecycle rule `expire-raw-24h` deletes `raw/` after 1 day; public dev domain `pub-2f7a0a564ed847bbbf97e0552e2d6a6a.r2.dev` (swap for a custom domain before launch — r2.dev is rate-limited).
- **S3 creds caveat**: R2 access keys are DERIVED from a Cloudflare API token (access_key_id = token id, secret = sha256(token value)). If that token ("stickerbook"-era token with R2 Edit + keller.cv DNS Edit) is revoked or rotated in the Cloudflare dashboard, S3 access breaks — mint a proper R2 API token as a replacement if that happens.
- **Gemini**: GCP project `stickerbook-app-2026` (personal gmail), billing = same account as calendar app, key restricted to generativelanguage API.
- **fal.ai**: key "stickerbook" under personal account.
- **Domain target**: `stickerbook.ink` — verified available 2026-07-04, NOT yet purchased (~$5–10/yr). Buy before public launch.

## Env vars (set in Vercel Prod+Preview and apps/web/.env.local)
`DATABASE_URL` · `R2_ACCOUNT_ID/R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY/R2_BUCKET/R2_PUBLIC_URL` · `FAL_KEY` · `GEMINI_API_KEY` · `BETTER_AUTH_SECRET` · `BETTER_AUTH_URL` (currently the vercel.app URL — update to stickers.keller.cv when auth ships) · `GOOGLE_CLIENT_ID/SECRET` (**pending** — OAuth client not yet created; auth routes 503 gracefully).

## Cost guardrails
- Idle target: $0/mo. Per-500-captures: ~$20 (Gemini dominates; batch mode halves).
- **Never** route user images through `next/image`/Vercel optimizer (Hobby: 5K transformations — evaporates instantly). Serve from R2 custom domain with pre-generated sizes (thumb/feed/full) written at pipeline time.
- Vercel Hobby caps: 100K function invocations/mo — feed endpoints must paginate + cache; no per-scroll-tick function calls.
- R2 lifecycle rule: `raw/` prefix auto-deletes after 24h (D7).
- Neon free: 0.5GB — store only metadata, never image bytes.

## Deploy
Vercel Git integration off `main`. Phone testing pre-deploy: Vercel preview URLs (HTTPS required for getUserMedia).
