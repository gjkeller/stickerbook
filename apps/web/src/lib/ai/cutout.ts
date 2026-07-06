import sharp from "sharp";
import { env, hasFal, hasGemini } from "@/env";
import { cutoutKey, getObject, publicUrl, putObject } from "@/lib/r2";
import { segmentWithSam } from "./fal";
import type { Cutout, CutoutInput, Detection } from "./types";

/**
 * Cutout step (capture-pipeline.md: segment/cut).
 *
 * PRIMARY: SAM 3 (fal-ai/sam-3/image) — one prompted call returns per-instance
 * masks; each mask PNG is the die-cut cutout. Best edges on real stickers.
 *
 * FALLBACK: gemini-2.5-flash-image extracts each NAMED sticker from the full
 * photo onto a solid magenta screen, then sharp flood-fills the magenta to
 * transparency and trims to a die-cut PNG. This is REAL inference (Gemini
 * genuinely isolates the sticker) — used when fal is unavailable / balance
 * locked. Verified 2026-07-05: clean transparent VERCEL/CURSOR/etc. cutouts.
 *
 * Both paths write transparent PNGs to R2 under cutouts/{captureId}/{i}.png.
 * The pipeline NEVER produces a fake/placeholder cutout — if every real path
 * fails, the sticker is dropped and surfaced as a pipeline error.
 */

const GEMINI_IMAGE_MODEL = "gemini-2.5-flash-image";

/** Small resting tilt so tray/twin placements feel hand-applied (design-language). */
function restTilt(seed: number): number {
  return ((seed * 47) % 15) - 7; // -7..+7 deg, deterministic per index
}

/**
 * Produce a cutout per detection. Returns one Cutout per successfully cut
 * sticker (order preserved). Throws only if NOTHING could be produced.
 */
export async function cutoutStickers(
  captureId: string,
  input: CutoutInput,
): Promise<{ cutouts: Cutout[]; provider: string }> {
  // --- PRIMARY: SAM 3 ---------------------------------------------------
  if (hasFal() && input.rawUrl) {
    try {
      const sam = await segmentWithSam(input.rawUrl, "sticker");
      const usable = sam.masks.filter((m) => (m.score ?? 1) >= 0.5);
      if (usable.length > 0) {
        const cutouts: Cutout[] = [];
        for (let i = 0; i < usable.length; i++) {
          const m = usable[i];
          const maskPng = Buffer.from(
            await (await fetch(m.url)).arrayBuffer(),
          );
          const trimmed = await sharp(maskPng)
            .ensureAlpha()
            .trim({ threshold: 10 })
            .png()
            .toBuffer();
          const key = cutoutKey(captureId, i);
          await putObject(key, trimmed, "image/png");
          const [cx, cy, w, h] = m.box ?? [0.5, 0.5, 0.3, 0.3];
          cutouts.push({
            cutoutKey: key,
            cutoutUrl: publicUrl(key),
            position: { x: cx, y: cy, width: w, height: h, rotation: restTilt(i) },
            confidence: m.score ?? 0.9,
            provider: "sam-3",
          });
        }
        return { cutouts, provider: "sam-3" };
      }
    } catch (err) {
      // fal locked / unavailable → fall through to Gemini image cutout.
      console.warn("[cutout] SAM 3 unavailable, falling back to gemini-image:", String(err));
    }
  }

  // --- FALLBACK: Gemini image extraction + chroma-key -------------------
  if (!hasGemini()) throw new Error("no_cutout_provider");
  const raw = await getObject(input.rawKey);
  const cutouts: Cutout[] = [];
  for (let i = 0; i < input.detections.length; i++) {
    const det = input.detections[i];
    try {
      const png = await geminiExtractCutout(raw, det);
      const key = cutoutKey(captureId, i);
      await putObject(key, png, "image/png");
      cutouts.push({
        cutoutKey: key,
        cutoutUrl: publicUrl(key),
        position: {
          x: det.box.x,
          y: det.box.y,
          width: det.box.width,
          height: det.box.height,
          rotation: restTilt(i),
        },
        confidence: det.confidence,
        provider: "gemini-image",
      });
    } catch (err) {
      console.warn(`[cutout] gemini-image failed for "${det.name}":`, String(err));
    }
  }
  if (cutouts.length === 0) throw new Error("cutout_produced_nothing");
  return { cutouts, provider: "gemini-image" };
}

/**
 * Extract one named sticker from the full photo onto a magenta screen via
 * gemini-2.5-flash-image, then chroma-key the magenta to transparency.
 */
async function geminiExtractCutout(raw: Buffer, det: Detection): Promise<Buffer> {
  const mime = "image/jpeg";
  const prompt =
    `This photo shows a laptop or surface with one or more die-cut stickers. ` +
    `Extract ONLY the single sticker best described as "${det.name}". ` +
    `Reproduce that one sticker exactly — its real shape, colors, any text, and its full white die-cut border — ` +
    `at a large size, centered on a SOLID PURE MAGENTA (#FF00FF) background that fills the entire frame. ` +
    `Do not include the laptop, other stickers, reflections, or any other background. Output a single image.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_IMAGE_MODEL}:generateContent?key=${env.GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mime, data: raw.toString("base64") } },
            ],
          },
        ],
      }),
    },
  );
  if (!res.ok) throw new Error(`gemini_image ${res.status}`);
  const json = await res.json();
  const part = (json.candidates?.[0]?.content?.parts ?? []).find(
    (p: { inlineData?: unknown; inline_data?: unknown }) =>
      p.inlineData || p.inline_data,
  );
  if (!part) throw new Error("gemini_image_no_output");
  const data = (part.inlineData ?? part.inline_data).data as string;
  return chromaKeyMagenta(Buffer.from(data, "base64"));
}

/**
 * Flood-fill magenta connected to the image border → transparent, then trim.
 * Border-connected fill (not global threshold) preserves any magenta/pink
 * that legitimately appears inside the sticker art.
 */
export async function chromaKeyMagenta(png: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(png)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;

  const isKey = (p: number) => {
    const R = data[p];
    const G = data[p + 1];
    const B = data[p + 2];
    // Magenta/pink: red high, green low, red-green gap wide.
    return R > 110 && G < 140 && R - G > 45 && B - G > -30;
  };

  const stack: number[] = [];
  for (let x = 0; x < W; x++) {
    stack.push(x, (H - 1) * W + x);
  }
  for (let y = 0; y < H; y++) {
    stack.push(y * W, y * W + W - 1);
  }
  const visited = new Uint8Array(W * H);
  while (stack.length) {
    const idx = stack.pop()!;
    if (idx < 0 || idx >= W * H || visited[idx]) continue;
    const p = idx * 4;
    if (!isKey(p)) continue;
    visited[idx] = 1;
    data[p + 3] = 0; // clear alpha
    const x = idx % W;
    const y = (idx - x) / W;
    if (x + 1 < W) stack.push(idx + 1);
    if (x > 0) stack.push(idx - 1);
    if (y + 1 < H) stack.push(idx + W);
    if (y > 0) stack.push(idx - W);
  }

  return sharp(data, { raw: { width: W, height: H, channels: 4 } })
    .png()
    .trim({ threshold: 12 })
    .png()
    .toBuffer();
}
