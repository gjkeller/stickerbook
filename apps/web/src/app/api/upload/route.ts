import { hasR2, hasDatabase } from "@/env";
import { rawKey, signUploadUrl } from "@/lib/r2";

/**
 * Signed-upload route STUB (foundation). Mints a presigned R2 PUT URL for a
 * raw lid photo. The full capture pipeline (batch row, segmentation, polish)
 * is workstream 02.
 *
 * Body: { filename: string, contentType: string }
 * → { key, url } | 503 when R2 is not configured.
 */
export async function POST(req: Request): Promise<Response> {
  if (!hasR2()) {
    return Response.json({ error: "r2_not_configured" }, { status: 503 });
  }

  let body: { filename?: string; contentType?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const filename = body.filename ?? "capture.jpg";
  const contentType = body.contentType ?? "image/jpeg";

  // TODO(02-capture): resolve the real user from the Better Auth session.
  const userId = hasDatabase() ? "session-user" : "anon";
  const key = rawKey(userId, filename);
  const url = await signUploadUrl(key, contentType);

  return Response.json({ key, url });
}
