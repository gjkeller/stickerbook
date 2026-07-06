/**
 * Typed contracts for the capture pipeline AI steps.
 * See docs/descriptive/capture-pipeline.md.
 *
 * Pipeline (as built 2026-07-05):
 *   detect+name : gemini-2.5-flash structured output over the raw photo
 *   segment/cut : SAM 3 (fal-ai/sam-3/image) per-instance masks — PRIMARY;
 *                 gemini-2.5-flash-image + chroma-key — FALLBACK (when fal is
 *                 unavailable / balance-locked).
 */

/** One die-cut sticker detected in a lid photo. */
export interface Detection {
  /** Short lowercase name read from the sticker art/text (Gemini). */
  name: string;
  /** Detection confidence [0,1]; below the floor it is dropped. */
  confidence: number;
  /**
   * Normalized bbox center + size in [0,1] source-image coords.
   * From Gemini `box_2d` when detection provides it, or from the SAM mask.
   * Gemini flash boxes are noisy — treat as a HINT, not ground truth.
   */
  box: { x: number; y: number; width: number; height: number };
}

/** Result of detection: every die-cut sticker Gemini found in the raw photo. */
export interface DetectResult {
  detections: Detection[];
  /** Source photo pixel dims, recorded for twin auto-build (capture_batches). */
  sourceDims: { w: number; h: number };
  /** Which model produced the detections (for logging/telemetry). */
  provider: string;
}

/** One cut-out die-cut sticker: a transparent PNG stored in R2. */
export interface Cutout {
  /** R2 key of the transparent die-cut PNG. */
  cutoutKey: string;
  /** Public URL for the cutout (R2_PUBLIC_URL), if configured. */
  cutoutUrl: string | null;
  /** Normalized bbox center + size in [0,1] source-image coords + resting tilt. */
  position: {
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
  };
  /** Segmentation confidence [0,1]. */
  confidence: number;
  /** Which provider produced this cutout: "sam-3" | "gemini-image". */
  provider: string;
}

export interface CutoutInput {
  /** R2 key of the raw source photo. */
  rawKey: string;
  /** Public URL of the raw photo (SAM needs a fetchable URL). */
  rawUrl: string | null;
  /** The detections to cut out (name drives the Gemini fallback prompt). */
  detections: Detection[];
  /** Source pixel dims. */
  sourceDims: { w: number; h: number };
}
