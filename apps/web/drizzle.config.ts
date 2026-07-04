import { defineConfig } from "drizzle-kit";

/**
 * Migrations are generated with `npm run db:generate` and committed under
 * ./drizzle. They are NOT run automatically — `npm run db:migrate` requires a
 * real DATABASE_URL (Neon), which does not exist yet.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
  // pgvector extension is not managed by drizzle-kit; the generated migration
  // is patched to `CREATE EXTENSION IF NOT EXISTS vector;` (see ./drizzle).
});
