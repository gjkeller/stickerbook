---
summary: What "satisfying" means here, beat by beat. Capture choreography, click budgets, haptics policy.
read_when:
  - Building or changing any user-facing flow, especially capture/onboarding
type: prescriptive
---

# ux principles

## The satisfaction formula (from research: Apple doc scanner, Pokémon GO, iOS lift-subject, Shazam)
anticipation → live responsiveness → decisive moment → multi-sensory reveal. Concretely:
- Live viewfinder must feel ALIVE: cheap hint outlines shimmer over sticker-like contours, count chip ("7 stickers spotted"), glare coaching ("tilt to kill glare" from luminance analysis). Hints are theater — never block on their accuracy.
- **Manual shutter** (deliberate: framing is part of the fun). Big, chunky, fires on touch-down, haptic tick.
- Post-capture ceremony: freeze frame → die-cut outlines trace each sticker → stickers **peel off the photo one-by-one** into a tray, sound tick each. Progress choreography driven by real pipeline events, never a canned spinner.
- Async polish: BiRefNet cutout drives the reveal (1–3s); Gemini deglare/vibrancy arrives 5–15s later and swaps in with a shimmer. **The ceremony never waits for the slow step.**
- Reveal ends in a settling beat — sticker wobbles, locks in. Particle burst reserved for special moments (first-owner, rare match) so it stays meaningful.
- Continuous transitions: every animation picks up where the last frame left off. Nothing resets, nothing jump-cuts.
- Sound design is a first-class citizen (iOS has no async haptics — audio + motion carry the feel).

## Onboarding (THE most important flow — D9)
Landing → scan → ceremony → names → twin auto-build → ego bait → claim gate → share card. Beats:
1. Mobile landing: near-zero copy, one pill: **scan your lid**. Desktop landing: QR handoff ("grab your phone") + browsable feed; scanned stickers appear on desktop in realtime (2s poll/SSE is fine).
2. Pre-permission interstitial before the camera prompt (denied iOS camera permission is near-unrecoverable). In-app browsers (IG/X/TikTok WKWebView block getUserMedia): detect → "open in Safari" instructions.
3. Batch lid scan: per-sticker positions/rotations from the source photo are STORED (schema requirement) → the twin auto-builds replicating their real arrangement. Side-by-side reveal: your lid / your twin. This is the screenshot moment.
4. Ego bait: "4 of your stickers are new to the catalog — FIRST OWNER" / rarity counts. Blurred if logged out (growth-playbook amplifier 2).
5. Claim gate → Google/passkey → handle → share card, one-tap share.
Time-to-wow < 60s. Single-sticker captures skip the twin beat.

## Click budgets (hard limits)
- Capture happy path: 1 tap (shutter). Batch triage: 0 required taps beyond swipes; name edit = 1 tap → inline edit.
- Landing to camera open: 2 taps max (CTA + permission).
- Sign-in: never more than 3 interactions before back to context.

## Pill-line UI
Super clean pill-shaped chrome (buttons, chips, filters). The loud, chaotic energy lives in the sticker CONTENT and typography, never in widget shapes. See `design-language.md`.

## Haptics policy (D13, verified on-device)
- iOS: single system tick via invisible native `<input type="checkbox" switch>` overlaid on the tap target. Shutter + triage accept + arranger place. That's it — garnish, not pillar. No async, no patterns.
- Android: `navigator.vibrate` where free. Best-effort only.
- Desktop: none; hover/cursor micro-interactions instead (grab cursors, tilt-straighten, peel-corner).

## Device split
- Phone = capture device. Desktop = browse/arrange device. Both first-class for their role; capture must also work on desktop webcams as a degraded-but-functional path (file upload fallback).
- iOS Safari constraints (accepted, designed around): 720p stream, no torch, no ImageCapture. `<input type="file" capture>` offered for max-res needs.
