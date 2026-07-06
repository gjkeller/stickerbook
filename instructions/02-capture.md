---
summary: The capture flow end-to-end at FULL polish. The project lives or dies here.
read_when:
  - Assigned this workstream
status: in-progress
---

# 02 — capture

Read `docs/prescriptive/ux-principles.md` before every session on this stream. Choreography beats are the spec; pipeline events drive beats.

- [x] Camera screen: getUserMedia viewfinder, playsinline, permission pre-interstitial, in-app-browser detect → Safari instructions, file-input fallback. `CaptureFlow.tsx`. Desktop file-upload path verified; on-device iPhone test still TODO (needs preview deploy).
- [~] Live hints: shimmer sweep + a static "line up your stickers" chip render in the viewfinder. Real contour detection + "N spotted" count + glare coaching NOT wired yet (theater only, non-blocking). 
- [x] Shutter: chunky red 86px, touch-down fire, overlaid native `<input switch>` haptic tick, Web-Audio shutter sound. On-device feel check by user still TODO.
- [x] Upload → pipeline: raw→R2, detect+name (Gemini 2.5 flash), cutout (SAM 3 primary / Gemini-image fallback), positions + per-sticker status in Postgres, `GET /api/capture/[id]` polling. Proof: E2E test on `prototypes/test-laptop.jpg` → 6/6 real detections, 6 real cutout PNGs in R2 `cutouts/`.
- [x] Ceremony renderer: freeze → trace outlines → peel-into-tray → tray, sound ticks, driven by real status polling. Proof: browser run screenshots (freeze+trace, 6 peeled, triage, done). NOTE: trace-outline positions use Gemini's noisy box hints and are visibly offset; SAM 3 masks (blocked on fal balance) will give tight geometry.
- [ ] Async polish: Gemini deglare/vibrancy + structured metadata → shimmer-swap. SKIPPED this round per scope (deglare comes later).
- [ ] Embedding + canonical matching (auto-link / new canonical / first-owner). Not started.
- [x] Triage swipe-through: real cutout + real AI name below, 1-tap inline edit, AI-read/confidence tag, swipe + dots. "add N to library" = local stub (console + localStorage). Proof: browser run (edited "cursor"→"cursor ide", 6 added to localStorage).
- [~] Cutout quality: verified clean die-cut edges on the 6-sticker synthetic-realistic test image (cursor/vercel etc.). ≥10 real-world stickers incl. dark lids/glare/clear-vinyl still TODO — best done once SAM 3 is unblocked (fal balance).
- [x] Flipped `docs/descriptive/capture-pipeline.md` planned→live for detect/name/cutout/ceremony; noted polish + matching still planned and the fal-balance blocker.

## Blockers
- **fal.ai balance exhausted** (403 "User is locked") → SAM 3 (primary cutout) + BiRefNet can't run; pipeline is on the Gemini-image cutout fallback. Top up at fal.ai/dashboard/billing.
