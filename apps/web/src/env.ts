/**
 * Central env access. The whole app must boot with ZERO secrets set
 * (dev-server-without-creds requirement, see instructions/01-foundation.md).
 * Nothing here throws on import: helpers read env lazily and degrade to
 * mock/no-op behavior when a var is absent.
 */

function get(name: string): string | undefined {
  const v = process.env[name];
  return v && v.length > 0 ? v : undefined;
}

export const env = {
  // Database (Neon Postgres)
  DATABASE_URL: get("DATABASE_URL"),

  // Cloudflare R2 (S3-compatible)
  R2_ACCOUNT_ID: get("R2_ACCOUNT_ID"),
  R2_ACCESS_KEY_ID: get("R2_ACCESS_KEY_ID"),
  R2_SECRET_ACCESS_KEY: get("R2_SECRET_ACCESS_KEY"),
  R2_BUCKET: get("R2_BUCKET"),
  R2_PUBLIC_URL: get("R2_PUBLIC_URL"),

  // AI pipeline
  FAL_KEY: get("FAL_KEY"),
  GEMINI_API_KEY: get("GEMINI_API_KEY"),

  // Better Auth
  BETTER_AUTH_SECRET: get("BETTER_AUTH_SECRET"),
  BETTER_AUTH_URL: get("BETTER_AUTH_URL") ?? "http://localhost:3000",
  GOOGLE_CLIENT_ID: get("GOOGLE_CLIENT_ID"),
  GOOGLE_CLIENT_SECRET: get("GOOGLE_CLIENT_SECRET"),
} as const;

/** True when Postgres creds exist; DB layer refuses to connect otherwise. */
export const hasDatabase = () => Boolean(env.DATABASE_URL);

/** True when R2 is fully configured. */
export const hasR2 = () =>
  Boolean(
    env.R2_ACCOUNT_ID &&
      env.R2_ACCESS_KEY_ID &&
      env.R2_SECRET_ACCESS_KEY &&
      env.R2_BUCKET,
  );

/** True when Google OAuth is configured. */
export const hasGoogleOAuth = () =>
  Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

/** True when Better Auth has a signing secret. */
export const hasAuth = () => Boolean(env.BETTER_AUTH_SECRET);

/** True when the fal.ai segmentation service is configured. */
export const hasFal = () => Boolean(env.FAL_KEY);

/** True when the Gemini polish service is configured. */
export const hasGemini = () => Boolean(env.GEMINI_API_KEY);
