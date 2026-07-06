import { env, hasFal } from "@/env";

/**
 * fal.ai SAM 3 segmenter (capture-pipeline.md: segment step, PRIMARY).
 *
 * Meta SAM 3 (fal-ai/sam-3/image) is a promptable segmentation model: given a
 * text prompt ("sticker") it returns per-instance pixel masks + normalized
 * boxes + confidence scores for up to `max_masks` objects in a SINGLE call.
 * For die-cut stickers (sharp physical edges) this beats a bbox-then-matte
 * approach and gives clean cutouts directly from the mask.
 *
 * Queue REST API: https://fal.ai/models/fal-ai/sam-3/image/api
 *   POST https://queue.fal.run/fal-ai/sam-3/image   -> { request_id }
 *   GET  .../requests/{id}/status
 *   GET  .../requests/{id}                          -> result
 *
 * Output: { masks: [{url}], boxes: [[cx,cy,w,h]], scores: [n] } — masks are
 * PNG URLs (the source with the mask applied, transparent elsewhere).
 *
 * KNOWN BLOCKER (2026-07-05): the fal account balance is exhausted, so every
 * fal endpoint returns 403 "User is locked". `segmentWithSam` throws
 * `fal_unavailable` in that case and the caller falls back to the Gemini-image
 * cutout path (cutout.ts). Top up at fal.ai/dashboard/billing to re-enable.
 */

const BASE = "https://queue.fal.run/fal-ai/sam-3/image";

export interface SamMask {
  /** URL of the masked PNG (subject on transparent background). */
  url: string;
  /** Normalized [cx, cy, w, h] box, or null if not returned. */
  box: [number, number, number, number] | null;
  /** Confidence score [0,1], or null. */
  score: number | null;
}

export interface SamResult {
  masks: SamMask[];
}

function authHeaders() {
  return {
    Authorization: `Key ${env.FAL_KEY}`,
    "Content-Type": "application/json",
  };
}

/**
 * Run SAM 3 text-prompted segmentation over an image URL.
 * @param imageUrl publicly-fetchable URL of the raw photo (R2 public URL)
 * @param prompt   text prompt, default "sticker"
 */
export async function segmentWithSam(
  imageUrl: string,
  prompt = "sticker",
  { maxMasks = 32, timeoutMs = 60_000 }: { maxMasks?: number; timeoutMs?: number } = {},
): Promise<SamResult> {
  if (!hasFal()) throw new Error("fal_not_configured");

  const submit = await fetch(BASE, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      image_url: imageUrl,
      prompt,
      return_multiple_masks: true,
      max_masks: maxMasks,
      include_scores: true,
      include_boxes: true,
      apply_mask: true,
      output_format: "png",
    }),
  });

  if (submit.status === 403) {
    const t = await submit.text();
    throw new Error(`fal_unavailable: ${t.slice(0, 160)}`);
  }
  if (!submit.ok) {
    const t = await submit.text();
    throw new Error(`sam_submit_failed ${submit.status}: ${t.slice(0, 160)}`);
  }

  const { request_id } = (await submit.json()) as { request_id: string };

  // Poll the queue until the request completes.
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const status = await fetch(`${BASE}/requests/${request_id}/status`, {
      headers: authHeaders(),
    });
    const s = (await status.json()) as { status: string };
    if (s.status === "COMPLETED") break;
    if (s.status === "FAILED") throw new Error("sam_request_failed");
    await new Promise((r) => setTimeout(r, 900));
  }

  const result = await fetch(`${BASE}/requests/${request_id}`, {
    headers: authHeaders(),
  });
  if (!result.ok) {
    const t = await result.text();
    throw new Error(`sam_result_failed ${result.status}: ${t.slice(0, 160)}`);
  }

  const out = (await result.json()) as {
    masks?: Array<{ url: string }>;
    boxes?: Array<[number, number, number, number]>;
    scores?: number[];
  };

  const masks: SamMask[] = (out.masks ?? []).map((m, i) => ({
    url: m.url,
    box: out.boxes?.[i] ?? null,
    score: out.scores?.[i] ?? null,
  }));

  return { masks };
}
