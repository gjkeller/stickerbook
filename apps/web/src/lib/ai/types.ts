/**
 * Typed contracts for the capture pipeline AI steps.
 * See docs/descriptive/capture-pipeline.md (steps b + d).
 */

/** One die-cut sticker found in a lid photo, with where it sat in the frame. */
export interface Cutout {
  /** R2 key of the transparent die-cut PNG (BiRefNet output). */
  cutoutKey: string;
  /** Normalized bbox center + size in [0,1] source-image coordinates. */
  position: {
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
  };
  /** Segmentation confidence [0,1]. */
  confidence: number;
}

/** Result of step (b): detect + segment all stickers in a raw lid photo. */
export interface SegmentResult {
  cutouts: Cutout[];
  /** Source photo pixel dims, recorded for twin auto-build (capture_batches). */
  sourceDims: { w: number; h: number };
}

/** Result of step (d): polish one cutout + derive metadata. */
export interface PolishResult {
  /** R2 key of the polished final PNG (deglared, vibrancy-corrected). */
  polishedKey: string;
  metadata: {
    name: string;
    tags: string[];
    colors: string[];
    company: string | null;
    foil: boolean;
    /** Post-hoc moderation verdict (Gemini rubric, architecture.md). */
    moderation: "ok" | "flagged";
  };
}

export interface Segmenter {
  /** Step (b): fal.ai BiRefNet + bbox detection over a raw R2 image. */
  segment(imageKey: string): Promise<SegmentResult>;
}

export interface Polisher {
  /** Step (d): Gemini 2.5 Flash Image polish + structured metadata. */
  polish(imageKey: string): Promise<PolishResult>;
}
