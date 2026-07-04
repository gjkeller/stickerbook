import { hasFal } from "@/env";
import type { SegmentResult, Segmenter } from "./types";

/**
 * fal.ai BiRefNet segmenter (capture-pipeline.md step b).
 *
 * STUB: returns deterministic mock cutouts when FAL_KEY is absent so the whole
 * capture flow can be exercised locally without any keys. Replace the marked
 * block with the real fal.ai call once FAL_KEY is provisioned.
 */
export const falSegmenter: Segmenter = {
  async segment(imageKey: string): Promise<SegmentResult> {
    if (!hasFal()) return mockSegment(imageKey);

    // TODO(real): call fal.ai BiRefNet + bbox detection here.
    //   import { fal } from "@fal-ai/client";
    //   fal.config({ credentials: env.FAL_KEY });
    //   const out = await fal.subscribe("fal-ai/birefnet", { input: {...} });
    //   → upload each cutout PNG to R2, return keys + positions.
    // Until wired, behave like the mock so callers get a valid shape.
    return mockSegment(imageKey);
  },
};

function mockSegment(imageKey: string): SegmentResult {
  return {
    sourceDims: { w: 1280, h: 960 },
    cutouts: [
      {
        cutoutKey: `cutouts/mock/${imageKey.split("/").pop()}-1.png`,
        position: { x: 0.32, y: 0.4, width: 0.18, height: 0.18, rotation: -6 },
        confidence: 0.94,
      },
      {
        cutoutKey: `cutouts/mock/${imageKey.split("/").pop()}-2.png`,
        position: { x: 0.61, y: 0.55, width: 0.15, height: 0.2, rotation: 9 },
        confidence: 0.88,
      },
    ],
  };
}
