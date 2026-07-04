import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { passkey } from "@better-auth/passkey";
import {
  env,
  hasAuth,
  hasDatabase,
  hasGoogleOAuth,
} from "@/env";
import { getDb } from "@/db";
import { schema } from "@/db/schema";

/**
 * Better Auth is wired for Google OAuth + passkeys with a `handle` field
 * captured at signup (data-model.md → users).
 *
 * It is fully OPTIONAL at boot: without BETTER_AUTH_SECRET + DATABASE_URL the
 * instance is `null` and the /api/auth route returns 503. The dev server boots
 * with zero secrets (instructions/01-foundation.md).
 */
function build() {
  if (!hasAuth() || !hasDatabase()) return null;

  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema,
    }),
    // Extra profile field collected at signup.
    user: {
      additionalFields: {
        handle: { type: "string", required: false, unique: true },
        avatarKey: { type: "string", required: false },
      },
    },
    socialProviders: hasGoogleOAuth()
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID!,
            clientSecret: env.GOOGLE_CLIENT_SECRET!,
          },
        }
      : undefined,
    plugins: [passkey()],
  });
}

export const auth = build();

/** True when auth is live (secrets present). Used by the route handler. */
export const authEnabled = auth !== null;
