---
summary: The capture flow end-to-end at FULL polish. The project lives or dies here.
read_when:
  - Assigned this workstream
status: not-started
---

# 02 — capture

Read `docs/prescriptive/ux-principles.md` before every session on this stream. Choreography beats are the spec; pipeline events drive beats.

- [ ] Camera screen: getUserMedia viewfinder, playsinline, permission pre-interstitial, in-app-browser detect → Safari instructions, file-input fallback. Proof: works on real iPhone via preview deploy.
- [ ] Live hints: contour shimmer + "N stickers spotted" chip + glare coaching. Cheap, never blocking. Proof: video clip on phone.
- [ ] Shutter: chunky, touch-down fire, overlaid native switch haptic tick. Proof: on-device feel check by user.
- [ ] Upload → pipeline: raw to R2, BiRefNet segment (batch: all stickers in frame), positions recorded, status endpoint. Proof: pipeline test with a real lid photo, cutout PNGs in R2.
- [ ] Ceremony renderer: freeze → trace → peel-one-by-one → tray, sound ticks, driven by status polling. Proof: video clip.
- [ ] Async polish: Gemini deglare/vibrancy + structured metadata (name/tags/foil/moderation) → shimmer-swap. Graceful skip on failure. Proof: before/after pair.
- [ ] Embedding + canonical matching (auto-link / new canonical / first-owner assignment). Proof: two captures of same sticker from different accounts link to one canonical.
- [ ] Triage swipe-through: sticker + name below, 1-tap inline edit, details view. Zero required taps. Proof: video clip.
- [ ] Cutout quality pass on ≥10 real stickers incl. dark lids, glare, clear-vinyl. Proof: gallery screenshot + failure notes.
- [ ] Flip `docs/descriptive/capture-pipeline.md` planned→live; correct any drift.
