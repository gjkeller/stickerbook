import { getObject, publicUrl } from "@/lib/r2";
import { detectStickers } from "@/lib/ai/detect";
import { cutoutStickers } from "@/lib/ai/cutout";
import {
  getBatch,
  setBatchStatus,
  setStickers,
  updateSticker,
  type StickerItem,
} from "./store";

/**
 * Server-side capture pipeline (capture-pipeline.md).
 *
 *   1. detect+name  gemini-2.5-flash over the raw photo
 *   2. cut          SAM 3 (primary) / gemini-image (fallback) per sticker
 *
 * Each transition is written to the store so the client status poller can
 * drive the ceremony on REAL events (detected -> cut -> done). Never fakes a
 * result: on failure the batch/sticker is marked failed with a reason.
 */
export async function runPipeline(batchId: string, rawKey: string): Promise<void> {
  try {
    const raw = await getObject(rawKey);
    const mime = rawKey.endsWith(".png") ? "image/png" : "image/jpeg";
    const sharp = (await import("sharp")).default;
    const meta = await sharp(raw).metadata();
    const dims = { w: meta.width ?? 0, h: meta.height ?? 0 };

    // 1. detect ------------------------------------------------------------
    await setBatchStatus(batchId, "detecting", { sourceDims: dims });
    const detect = await detectStickers(raw, mime, dims);
    if (detect.detections.length === 0) {
      await setBatchStatus(batchId, "done", { error: "no_stickers_detected" });
      await setStickers(batchId, []);
      return;
    }

    const items: StickerItem[] = detect.detections.map((d, i) => ({
      index: i,
      name: d.name,
      confidence: d.confidence,
      state: "detected",
      cutoutUrl: null,
      cutoutKey: null,
      position: { ...d.box, rotation: 0 },
      provider: null,
    }));
    await setStickers(batchId, items);

    // 2. cut ---------------------------------------------------------------
    await setBatchStatus(batchId, "cutting");
    const { cutouts, provider } = await cutoutStickers(batchId, {
      rawKey,
      rawUrl: publicUrl(rawKey),
      detections: detect.detections,
      sourceDims: dims,
    });

    // Map cutouts back onto sticker items. SAM may return a different count
    // than detection; align by index (both preserve source order).
    for (let i = 0; i < items.length; i++) {
      const c = cutouts[i];
      if (c) {
        await updateSticker(batchId, i, {
          state: "done",
          cutoutUrl: c.cutoutUrl,
          cutoutKey: c.cutoutKey,
          position: c.position,
          provider: c.provider,
        });
      } else {
        await updateSticker(batchId, i, { state: "failed" });
      }
    }

    await setBatchStatus(batchId, "done");
    console.log(
      `[pipeline] batch ${batchId}: detected ${detect.detections.length}, cut ${cutouts.length} via ${provider}`,
    );
  } catch (err) {
    console.error(`[pipeline] batch ${batchId} failed:`, err);
    await setBatchStatus(batchId, "failed", { error: String(err) });
  }
}

export { getBatch };
