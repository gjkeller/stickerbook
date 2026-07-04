---
summary: Deploy, env, domains, cost guardrails. PLANNED until first deploy.
read_when:
  - Deploying, configuring env, or anything billing-related
type: descriptive
status: planned
---

# ops

> Status: **planned**.

## Domains
- Interim prod: `stickers.keller.cv` (CNAME → Vercel).
- Target: `stickerbook.ink` — verified available 2026-07-04, NOT yet purchased (~$5–10/yr). Buy before public launch.

## Env vars (planned)
`DATABASE_URL` (Neon) · `R2_ACCOUNT_ID/R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY/R2_BUCKET` · `FAL_KEY` · `GEMINI_API_KEY` · `BETTER_AUTH_SECRET` · `GOOGLE_CLIENT_ID/SECRET`.

## Cost guardrails
- Idle target: $0/mo. Per-500-captures: ~$20 (Gemini dominates; batch mode halves).
- **Never** route user images through `next/image`/Vercel optimizer (Hobby: 5K transformations — evaporates instantly). Serve from R2 custom domain with pre-generated sizes (thumb/feed/full) written at pipeline time.
- Vercel Hobby caps: 100K function invocations/mo — feed endpoints must paginate + cache; no per-scroll-tick function calls.
- R2 lifecycle rule: `raw/` prefix auto-deletes after 24h (D7).
- Neon free: 0.5GB — store only metadata, never image bytes.

## Deploy
Vercel Git integration off `main`. Phone testing pre-deploy: Vercel preview URLs (HTTPS required for getUserMedia).
