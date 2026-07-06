---
summary: The capture pipeline as built. Detection + naming + cutout are LIVE; polish + matching still planned.
read_when:
  - Working on capture, segmentation, polish, or ceremony timing
type: descriptive
status: live
---

# capture pipeline

> Status: **live** (detection, naming, cutout, ceremony) as of 2026-07-05.
> Polish (deglare/vibrancy), embedding + canonical matching, and the twin
> auto-build are still **planned**. The choreography contract (what fires when)
> is prescriptive (`ux-principles.md`); this doc is the technical realization
> and tracks `apps/web/src`.

## Client (`/capture`, mobile-first)
`apps/web/src/app/capture/CaptureFlow.tsx` (+ `useCeremonySound.ts`).
1. Permission pre-interstitial → `getUserMedia({video:{facingMode:'environment'}})`,
   `<video playsinline muted autoplay>`. In-app-browser detection (IG/X/TikTok/Line
   UA) → "open in Safari/Chrome" notice. File-upload fallback (`<input type="file"
   capture="environment">`) everywhere; it runs the SAME pipeline.
2. Chunky shutter fires on `pointerdown`; invisible native `<input type="checkbox"
   switch>` overlays the tap target for the iOS haptic tick (D13). Web-Audio
   shutter/tick/success sounds carry the feel.
3. Snap → canvas grab → freeze frame → POST the JPEG data-URI to `/api/capture`.
4. Poll `GET /api/capture/[id]` (1.2s). Ceremony beats advance on REAL events:
   traced outlines per detection, each real cutout PNG peels into the tray as its
   `state` flips to `done`, then triage swipe-through with the real AI names
   (tap name = inline edit). "add N to library" is a local stub (console +
   `localStorage['stickerbook:library']`) — persistence is a later stream.

## Server pipeline (`apps/web/src/lib/…`, route handlers, node runtime)
| Step | Service | Latency | Drives | Status |
|---|---|---|---|---|
| a. store raw | R2 `raw/` (24h lifecycle) | ~0 | freeze-frame beat | live |
| b. detect + name | Gemini `gemini-2.5-flash` structured output | 5–17s | trace + name beats | live |
| c. cut (segment) | **SAM 3** (`fal-ai/sam-3/image`) primary; **Gemini `gemini-2.5-flash-image`** fallback | ~7s/sticker | peel-off beat | live (fallback active) |
| d. record positions | Neon (`capture_batches.source_photo_dims` + per-sticker `captures.ai_meta.position`) | — | twin auto-build | partial (dims + rough box stored; SAM masks give tight positions) |
| e. polish + metadata | Gemini 2.5 Flash Image deglare/vibrancy | — | shimmer-swap | planned (skipped this round) |
| f. embed + match | embedding → pgvector | — | first-owner beat | planned |

### b. Detection + naming (`src/lib/ai/detect.ts`)
`gemini-2.5-flash`, structured JSON output (`box_2d`, `name`, `confidence`) with a
prompt tuned to detect **applied die-cut stickers** and reject etched/embossed
logos, glare, and surface texture. Confidence floor `0.5`.
Verified 2026-07-05 on `prototypes/test-laptop.jpg` (realistic MacBook lid, 6
stickers + an embossed Apple logo + wood grain): **6/6 named correctly** (cursor,
go, green mascot, rust, figma, vercel); the Apple logo and wood were correctly
**not** detected. NOTE: `gemini-2.5-flash` `box_2d` output is noisy (shifts 10–20%
of frame run-to-run) — boxes are treated as ROUGH HINTS only; localization is
owned by the cutout step, never by tight cropping from these boxes.

### c. Cutout (`src/lib/ai/cutout.ts`, `src/lib/ai/fal.ts`)
- **PRIMARY — SAM 3** (`fal-ai/sam-3/image`, fal queue REST API): one text-prompted
  call (`prompt:"sticker"`, `return_multiple_masks`, `max_masks:32`,
  `include_scores`, `include_boxes`, `apply_mask`) returns per-instance PNG masks +
  normalized `[cx,cy,w,h]` boxes + scores. Each mask is trimmed and stored as the
  die-cut cutout. ~$0.005/call. Score floor `0.5`.
- **FALLBACK — Gemini image + chroma-key**: `gemini-2.5-flash-image` extracts each
  NAMED sticker from the full photo onto a solid magenta screen; `sharp`
  border-connected flood-fill keys the magenta to transparency and trims to the
  die-cut. Real inference; used when fal is unavailable. Verified 2026-07-05:
  clean transparent cursor/vercel/etc. cutouts stored to R2 `cutouts/`.
- **KNOWN BLOCKER (2026-07-05):** the fal.ai account balance is exhausted (every
  fal endpoint returns 403 "User is locked"), so SAM 3 cannot run yet and the
  pipeline uses the Gemini-image fallback. Top up at fal.ai/dashboard/billing to
  make SAM 3 the active provider.

Both write transparent PNGs to R2 `cutouts/{batchId}/{i}.png` (public URL via
`R2_PUBLIC_URL`). The pipeline NEVER emits a fake/placeholder cutout: on failure a
sticker is marked `failed` and the batch surfaces an error.

### State (`src/lib/capture/store.ts`)
Postgres-backed (`captures` / `capture_batches`) so state survives serverless
instances; in-memory fallback when `DATABASE_URL` is absent. A per-batch "control"
capture row carries `batchStatus`; one capture row per sticker carries index /
state / cutout URL / position in `ai_meta`. A `demo-anon` user row is ensured until
Better Auth session wiring lands. Batch status:
`uploaded → detecting → cutting → done | failed`; per-sticker:
`detected → done | failed`.

## Cost per capture (measured)
- Detection: 1 × `gemini-2.5-flash` (~0.7K prompt + image tokens) ≈ **<$0.001**.
- Cutout, SAM 3 path: **~$0.005** flat (one call, all stickers).
- Cutout, Gemini-image fallback: ~$0.039 per sticker image gen → ~$0.04 × N (this
  is the expensive path; SAM 3 is ~50× cheaper for a multi-sticker lid and is the
  reason it's primary).
- **Per typical 6-sticker lid: ~$0.006 on SAM 3; ~$0.24 on the Gemini-image
  fallback.** Polish (planned) would add ~$0.039/sticker, batchable to half.
