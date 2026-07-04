---
summary: Scaffold app, infra accounts, auth, storage, DB. Prereq for all other streams.
read_when:
  - Assigned this workstream
status: not-started
---

# 01 — foundation

Every task requires proof (commit SHA / command output / URL) noted inline before checking.

- [ ] Scaffold Next.js (App Router, TS, Tailwind) in `apps/web`; deploys green on Vercel Hobby. Proof: preview URL.
- [ ] Neon project + Drizzle wired; initial schema migration from `docs/descriptive/data-model.md` (users, canonical_stickers, captures, capture_batches, arrangements, arrangement_items) + pgvector extension. Proof: migration SHA + `select 1` from prod.
- [ ] R2 bucket + custom domain for public serving; lifecycle rule `raw/` 24h. Upload/read helpers. Proof: curl of an uploaded object via public domain.
- [ ] Better Auth: Google OAuth + passkeys + handle-at-signup. Proof: session cookie roundtrip on preview deploy.
- [ ] fal.ai + Gemini API keys in Vercel env; hello-world call for each behind a route handler. Proof: response logs.
- [ ] `stickers.keller.cv` CNAME → Vercel. Proof: HTTPS load.
- [ ] Flip `docs/descriptive/architecture.md` + `ops.md` planned→live sections to match what was actually built.
