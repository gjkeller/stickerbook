import { auth } from "@/auth";

/**
 * Better Auth catch-all handler. When auth is not configured (no secret / DB),
 * returns 503 so the app boots and browses fine without any creds.
 */
async function handler(req: Request): Promise<Response> {
  if (!auth) {
    return Response.json(
      { error: "auth_not_configured" },
      { status: 503 },
    );
  }
  return auth.handler(req);
}

export { handler as GET, handler as POST };
