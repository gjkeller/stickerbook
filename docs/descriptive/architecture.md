---
summary: Stack and system shape. PLANNED — flip sections to live as they're built.
read_when:
  - Any implementation work
type: descriptive
status: planned
---

# architecture

> Status: **planned** (no code yet). Chosen 2026-07-04 from infra research; update to match reality as built, section by section.

## Stack
| Layer | Choice | Notes |
|---|---|---|
| App | Next.js (App Router, TS) on **Vercel Hobby** | Free tier; watch 100K function-invocation cap — paginate + cache feed |
| DB | **Neon Postgres** (free) | Scale-to-zero, ~1s resume; via Drizzle ORM |
| Storage/CDN | **Cloudflare R2** | Free egress. ALL image serving direct from R2 (custom domain), NEVER through Vercel image optimizer |
| Auth | **Better Auth** | Google OAuth + passkey plugin; sessions in Neon; handles at signup |
| Background removal | **BiRefNet on fal.ai** | ~$0.001–0.003/img, 1–3s; drives the reveal |
| Touch-up | **Gemini 2.5 Flash Image** | ~$0.039/img (batch $0.0195); async post-reveal; also returns name/tags/foil-guess in same call where possible |
| Similarity/matching | CLIP-style embeddings + pgvector on Neon | Canonical matching (Phase 1 per D10) |
| Moderation | Same Gemini call, moderation rubric | Post-hoc flag → admin review |
| Realtime (QR handoff) | Short-poll 2s (upgrade path: SSE) | Hobby-scale pragmatism |

Cost envelope: ~$0/mo idle; ~$20/mo at 500 captures (Gemini dominates). See `ops.md`.

## System shape (planned)
- `apps/web` Next.js app: routes for landing, capture (getUserMedia), library, arranger, share pages, auth. Server actions/route handlers for pipeline orchestration.
- Capture pipeline: client posts still → R2 (raw, 24h lifecycle) → fal BiRefNet → cutout PNG to R2 → Gemini polish + metadata → final PNG + metadata to R2/Neon → embedding → canonical match. Client follows progress via per-capture status endpoint (poll) driving ceremony beats.
- Per-sticker capture positions/rotations stored (twin auto-build, D2/D9).
- HTTPS on LAN for phone dev: Vercel preview deploys or tailscale/ngrok.

## Environments
- Prod: stickers.keller.cv (CNAME to Vercel) until stickerbook.ink purchased.
- Dev: local + Vercel previews.
