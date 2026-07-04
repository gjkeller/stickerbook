import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env, hasDatabase } from "@/env";
import { schema } from "./schema";

/**
 * Lazily-constructed DB client. Importing this module is always safe with no
 * creds; a connection is only opened on first `getDb()`. Calling `getDb()`
 * without DATABASE_URL throws a clear error rather than a cryptic driver crash.
 */
let _pool: Pool | undefined;
let _db: ReturnType<typeof drizzle<typeof schema>> | undefined;

export function getDb() {
  if (!hasDatabase()) {
    throw new Error(
      "DATABASE_URL is not set. The database is not configured yet " +
        "(see apps/web/README.md → Neon setup).",
    );
  }
  if (!_db) {
    _pool = new Pool({ connectionString: env.DATABASE_URL });
    _db = drizzle(_pool, { schema });
  }
  return _db;
}

export { schema };
export * from "./schema";
