import { env, hasGemini } from "@/env";
import type { DetectResult, Detection } from "./types";

/**
 * Detection + naming (capture-pipeline.md step: detect).
 *
 * Uses gemini-2.5-flash structured output on the RAW photo to find every
 * applied die-cut sticker and read a short lowercase name from its art/text.
 * Verified 2026-07-05 on a realistic laptop photo: 6/6 stickers named
 * correctly (cursor, go, rust, figma, vercel, green mascot) with the embossed
 * Apple logo and wood-grain/glare correctly rejected.
 *
 * NOTE ON BOXES: gemini-2.5-flash `box_2d` output is noisy and can be shifted
 * by 10-20% of the frame between runs. We keep the box only as a rough hint;
 * localization/cutout is owned by SAM 3 (see cutout.ts). Nothing downstream
 * crops tightly from these boxes.
 */

const MODEL = "gemini-2.5-flash";
const ENDPOINT = (key: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${key}`;

/** Confidence floor — below this a detection is treated as background/texture. */
export const CONFIDENCE_FLOOR = 0.5;

const DETECT_PROMPT = `You are a detector for DIE-CUT VINYL STICKERS applied to laptops, water bottles, notebooks, and desks.

A die-cut sticker is a separate adhesive vinyl decal stuck ONTO a surface. It has its own printed artwork and usually a white/colored die-cut border, and it casts a tiny shadow / sits proud of the surface.

DETECT every die-cut sticker in the image. For each one return:
- "box_2d": [ymin, xmin, ymax, xmax] integers normalized 0-1000 (top-left origin). The box should fully enclose the ENTIRE sticker — every letter/glyph of its text, its artwork, and the full die-cut border. Err slightly larger rather than clipping.
- "name": a SHORT lowercase name. If the sticker has legible text or a well-known logo, read it and use that (a sticker reading "CURSOR" -> "cursor", a Rust gear -> "rust"). If there is no text and no recognizable brand, describe the art in 1-3 words (e.g. "green mascot"). NEVER invent a brand name you cannot actually see.
- "confidence": 0.0-1.0, how sure you are this is a real applied die-cut sticker (not something else).

DO NOT report:
- Logos, badges, or text ETCHED, PRINTED, EMBOSSED, or ENGRAVED into the object itself (e.g. an Apple logo cut into a laptop lid, a brand silk-screened on a bottle). Those are part of the object, not stickers.
- Reflections, glare, shadows, or highlights.
- Wood grain, fabric, brushed-metal texture, scratches, or any surface material.
- The laptop/object itself, keyboards, ports, or hardware.

If unsure whether something is a real applied sticker vs. printed-on artwork, give it a LOW confidence. It is better to omit a doubtful region than to hallucinate a sticker on background texture.

Return ONLY JSON matching the schema. If there are no stickers, return {"stickers": []}.`;

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    stickers: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          box_2d: { type: "ARRAY", items: { type: "INTEGER" } },
          name: { type: "STRING" },
          confidence: { type: "NUMBER" },
        },
        required: ["box_2d", "name", "confidence"],
      },
    },
  },
  required: ["stickers"],
};

interface RawSticker {
  box_2d: [number, number, number, number];
  name: string;
  confidence: number;
}

/**
 * Run Gemini detection over a raw JPEG/PNG buffer.
 * @param image raw image bytes
 * @param mime  "image/jpeg" | "image/png"
 * @param dims  source pixel dimensions (for the returned sourceDims)
 */
export async function detectStickers(
  image: Buffer,
  mime: string,
  dims: { w: number; h: number },
): Promise<DetectResult> {
  if (!hasGemini()) {
    throw new Error("gemini_not_configured");
  }

  const body = {
    contents: [
      {
        parts: [
          { text: DETECT_PROMPT },
          { inline_data: { mime_type: mime, data: image.toString("base64") } },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  };

  const res = await fetch(ENDPOINT(env.GEMINI_API_KEY!), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`gemini_detect_failed ${res.status}: ${text.slice(0, 200)}`);
  }

  const json = await res.json();
  const text: string | undefined =
    json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("gemini_detect_empty");

  let parsed: { stickers: RawSticker[] };
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("gemini_detect_bad_json");
  }

  const detections: Detection[] = (parsed.stickers ?? [])
    .filter((s) => Number(s.confidence) >= CONFIDENCE_FLOOR)
    .map((s) => {
      const [ymin, xmin, ymax, xmax] = s.box_2d.map((n) =>
        Math.min(1000, Math.max(0, Number(n))),
      );
      return {
        name: (s.name || "sticker").toLowerCase().trim().slice(0, 40),
        confidence: Number(s.confidence),
        box: {
          x: (xmin + xmax) / 2 / 1000,
          y: (ymin + ymax) / 2 / 1000,
          width: (xmax - xmin) / 1000,
          height: (ymax - ymin) / 1000,
        },
      };
    });

  return { detections, sourceDims: dims, provider: MODEL };
}
