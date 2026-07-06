---
summary: Scaffold app, infra accounts, auth, storage, DB. Prereq for all other streams.
read_when:
  - Assigned this workstream
status: not-started
---

# 01 — foundation

Every task requires proof (commit SHA / command output / URL) noted inline before checking.

- [x] Scaffold Next.js (App Router, TS, Tailwind v4) in `apps/web`; `npm run dev` + `npm run build` green, no TS errors, landing page renders. Deploy to Vercel still needs Greg (account link). Proof: local build output + landing screenshot.
- [x] Drizzle wired; initial schema migration from `docs/descriptive/data-model.md` (Better Auth user/session/account/verification/passkey + canonical_stickers, captures, capture_batches, arrangements, arrangement_items) + pgvector column & `CREATE EXTENSION vector`. **Migration generated but NOT run — needs Neon creds.** Proof: `drizzle/0000_vengeful_cloak.sql`.
- [x] R2 client helper (S3-compatible) + signed-upload route handler (`/api/upload`), `raw/` key prefix for 24h lifecycle. **Local only — bucket/custom-domain/lifecycle-rule need Greg; route returns 503 until R2 vars set.** Proof: 503 without creds, presigned URL path in `src/lib/r2.ts`.
- [x] Better Auth wired: Google OAuth + passkey plugin + `handle` field at signup. **Gracefully no-op'd (503) without secrets — needs BETTER_AUTH_SECRET + Google client + DB.** Proof: `/api/auth/session` → 503 with no creds.
- [x] fal.ai + Gemini client stubs with typed pipeline interfaces (segment/polish) behind route handlers (`/api/ai/segment`, `/api/ai/polish`); return mock data when keys absent. **Real API keys need Greg.** Proof: mock JSON responses, 200.
- [x] `stickers.keller.cv` CNAME → Vercel. Live 2026-07-05, returns 200. Neon/R2/fal/Gemini all provisioned + verified; env in Vercel.
- [x] Flip `ops.md` planned→live. Done 2026-07-05.
- [ ] Google OAuth client (GCP console-only) → `GOOGLE_CLIENT_ID/SECRET`; then set `BETTER_AUTH_URL=https://stickers.keller.cv`. Only remaining foundation item.
