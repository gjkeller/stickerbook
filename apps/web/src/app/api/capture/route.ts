import { after } from "next/server";
import { hasGemini, hasR2 } from "@/env";
import { putObject, rawKey } from "@/lib/r2";
import { createBatch } from "@/lib/capture/store";
import { runPipeline } from "@/lib/capture/pipeline";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * POST /api/capture — the real capture entry point (capture-pipeline.md).
 *
 * Accepts a photo as multipart form-data (field "photo") OR JSON
 * { image: "data:image/jpeg;base64,..." }. Stores the raw bytes to R2 under
 * raw/ (24h lifecycle), creates a batch, kicks off the async pipeline
 * (detect -> cut), and returns the batch id immediately so the client can
 * start polling and running the freeze-frame beat.
 *
 * The pipeline runs in-request (awaited before responding is too slow for the
 * ceremony), so we fire it WITHOUT awaiting and let the client poll
 * GET /api/capture/[id] for real per-sticker transitions.
 */
export async function POST(req: Request): Promise<Response> {
  if (!hasR2()) {
    return Response.json({ error: "r2_not_configured" }, { status: 503 });
  }
  if (!hasGemini()) {
    return Response.json({ error: "gemini_not_configured" }, { status: 503 });
  }

  let bytes: Buffer;
  let contentType = "image/jpeg";
  let filename = "capture.jpg";

  const ct = req.headers.get("content-type") ?? "";
  try {
    if (ct.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("photo");
      if (!(file instanceof File)) {
        return Response.json({ error: "no_photo" }, { status: 400 });
      }
      bytes = Buffer.from(await file.arrayBuffer());
      contentType = file.type || "image/jpeg";
      filename = file.name || "capture.jpg";
    } else {
      const body = (await req.json()) as { image?: string };
      if (!body.image) {
        return Response.json({ error: "no_image" }, { status: 400 });
      }
      const m = body.image.match(/^data:(image\/\w+);base64,(.+)$/);
      if (!m) {
        return Response.json({ error: "bad_data_uri" }, { status: 400 });
      }
      contentType = m[1];
      bytes = Buffer.from(m[2], "base64");
      filename = contentType === "image/png" ? "capture.png" : "capture.jpg";
    }
  } catch {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }

  if (bytes.length === 0 || bytes.length > 20 * 1024 * 1024) {
    return Response.json({ error: "bad_size" }, { status: 400 });
  }

  const key = rawKey("demo-anon", filename);
  await putObject(key, bytes, contentType);
  const id = await createBatch(key);

  // Fire the pipeline without blocking the response so the client can begin
  // the freeze-frame ceremony immediately. after() keeps the serverless
  // instance alive post-response (a bare dangling promise would be frozen
  // on Vercel the moment the response returns); bounded by maxDuration.
  after(() => runPipeline(id, key));

  return Response.json({ id });
}
