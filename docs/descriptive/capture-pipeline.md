---
summary: The capture pipeline as designed. PLANNED — must match implementation exactly once built.
read_when:
  - Working on capture, segmentation, polish, or ceremony timing
type: descriptive
status: planned
---

# capture pipeline

> Status: **planned**. The choreography contract (what fires when) is prescriptive (`ux-principles.md`); this doc is the technical realization and must track code.

## Client (phone, iOS Safari primary)
1. `getUserMedia({video:{facingMode:'environment'}})`, `<video playsinline muted>`. 720p ceiling accepted. In-app browser detection → "open in Safari" interstitial. Fallback everywhere: `<input type="file" capture="environment">`.
2. Live hints: cheap contour detection (OpenCV.js small, or MediaPipe) at low res driving shimmer outlines + count chip + luminance-based glare coaching. Theater only; failure of hints never blocks capture.
3. Shutter (overlaid native switch for haptic tick) → canvas-grab still → upload.

## Server pipeline (per batch)
| Step | Service | Latency | Drives |
|---|---|---|---|
| a. store raw | R2 (24h lifecycle) | ~0 | freeze-frame beat |
| b. detect+segment all stickers | fal.ai BiRefNet (+ bbox detection pass) | 1–3s | outline-trace + peel-off beats, one per sticker |
| c. record positions | Neon (`capture_batches.sticker_positions`) | — | twin auto-build |
| d. polish + metadata | Gemini 2.5 Flash Image: deglare/vibrancy + name/tags/foil/moderation in structured output | 5–15s async | shimmer-swap beat, name reveal |
| e. embed + match | embedding → pgvector vs canonicals | <1s | "+1 of 12" / first-owner beat |

Client polls per-capture status (2s) and advances ceremony beats on real transitions. Failure of (d) leaves the BiRefNet cutout as final — degraded gracefully, never blocks.

## Cost per capture
~$0.002 (segment) + ~$0.039 (polish, batchable to half) ≈ $0.04. At hobby volume: negligible. Polish is skippable per-capture if cost ever matters.
