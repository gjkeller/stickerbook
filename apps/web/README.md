# apps/web — stickerbook

Next.js (App Router, TypeScript, Tailwind v4) + Drizzle + Better Auth.

## Run locally (no secrets needed)

```bash
cd apps/web
npm install
npm run dev            # http://localhost:3000
```

The dev server boots with **zero** env vars. Each subsystem degrades:

- **DB** — `getDb()` throws a clear error until `DATABASE_URL` is set (nothing calls it at boot).
- **Auth** — `/api/auth/*` returns `503 auth_not_configured` until `BETTER_AUTH_SECRET` + `DATABASE_URL` exist.
- **R2** — `/api/upload` returns `503 r2_not_configured` until R2 vars exist.
- **AI** — `/api/ai/segment` and `/api/ai/polish` return **mock** data until `FAL_KEY` / `GEMINI_API_KEY` exist.

Copy `.env.example` → `.env.local` and fill in what you have.

## Database migrations

```bash
npm run db:generate    # regenerate SQL from src/db/schema.ts (safe, no DB)
npm run db:migrate     # apply to Neon — REQUIRES a real DATABASE_URL
```

Migrations under `drizzle/` are committed but **not yet run** (no DB creds).
The initial migration includes `CREATE EXTENSION IF NOT EXISTS vector;` for the
pgvector embedding column.

## What Greg must set up manually

These need real accounts/keys; the code is wired and waiting. Do them in order:

1. **Neon project** — create at [console.neon.tech](https://console.neon.tech),
   copy the pooled connection string into `DATABASE_URL`, then run
   `CREATE EXTENSION IF NOT EXISTS vector;` in the SQL editor and
   `npm run db:migrate`.
2. **Cloudflare R2 bucket** — [dash.cloudflare.com](https://dash.cloudflare.com) → R2.
   Create bucket `stickerbook`, connect a custom domain (→ `R2_PUBLIC_URL`), add a
   lifecycle rule deleting the `raw/` prefix after 24h, create an S3 API token →
   `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY`.
3. **Google OAuth client** — [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
   → OAuth client ID (Web). Redirect URI `http://localhost:3000/api/auth/callback/google`
   (add the prod URL too) → `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`. Also set
   `BETTER_AUTH_SECRET` (`openssl rand -base64 32`).
4. **fal.ai key** — [fal.ai/dashboard/keys](https://fal.ai/dashboard/keys) → `FAL_KEY`.
5. **Gemini key** — [Google AI Studio](https://aistudio.google.com/apikey) → `GEMINI_API_KEY`.
6. **Vercel link** — `vercel link` in `apps/web`, add all of the above as Project
   env vars, connect the Git repo, and point `stickers.keller.cv` (CNAME → Vercel).

## Scripts

| Script | What |
|---|---|
| `npm run dev` | dev server |
| `npm run build` | production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:generate` | regenerate Drizzle SQL |
| `npm run db:migrate` | apply migrations (needs `DATABASE_URL`) |
