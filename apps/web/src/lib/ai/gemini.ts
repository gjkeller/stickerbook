import { hasGemini } from "@/env";
import type { PolishResult, Polisher } from "./types";

/**
 * Gemini 2.5 Flash Image polisher (capture-pipeline.md step d):
 * deglare/vibrancy + name/tags/foil/moderation in a single structured call.
 *
 * STUB: returns mock metadata when GEMINI_API_KEY is absent. The pipeline
 * degrades gracefully — if polish fails, the BiRefNet cutout stays final.
 */
export const geminiPolisher: Polisher = {
  async polish(imageKey: string): Promise<PolishResult> {
    if (!hasGemini()) return mockPolish(imageKey);

    // TODO(real): call Gemini 2.5 Flash Image with a structured-output schema
    //   returning { polishedPng, name, tags, colors, company, foil, moderation }.
    //   Upload the polished PNG to R2, return its key + metadata.
    return mockPolish(imageKey);
  },
};

function mockPolish(imageKey: string): PolishResult {
  const base = imageKey.split("/").pop() ?? "sticker";
  return {
    polishedKey: `polished/mock/${base}.png`,
    metadata: {
      name: "friendly shell",
      tags: ["terminal", "devtools", "cli", "mascot"],
      colors: ["#17171A", "#00C46A"],
      company: null,
      foil: false,
      moderation: "ok",
    },
  };
}
