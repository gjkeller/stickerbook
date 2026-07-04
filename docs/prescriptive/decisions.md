---
summary: Decision log from the planning interview (2026-07-04). The "why" behind the app's shape.
read_when:
  - Questioning why something is the way it is
  - Considering changing product behavior
type: prescriptive
---

# decisions

Interview log, condensed. Each decision is settled; reopen only with the user.

**D1 — Collection = ownership + canonical matching.** Your library is stickers you physically own. Every capture is an *instance* auto-matched (image similarity) to a *canonical sticker* shared across users → enables "12 people own this", rarity, dedup. First uploader of a canonical sticker gets a permanent badge (working name FIRST OWNER; alternatives: OG, First Peel, №1).

**D2 — Capture: manual shutter, snap-then-reveal, batch.** User frames and taps a big shutter (framing is part of the fun — deliberate choice over auto-capture). Live viewfinder shows cheap hint outlines only (no hard dependency). All delight is choreographed post-capture: freeze → trace outlines → stickers peel off one-by-one → async polish swaps in with shimmer. Batch: one photo of a whole lid captures every sticker. Die-cut outline accuracy is non-negotiable.

**D3 — Metadata: AI auto-commits, review-not-form.** AI names/tags/describes each sticker from the same pipeline (controlled tag taxonomy, AI is the only tagger). Post-capture swipe-through shows sticker + name below; other metadata in details view. Zero required taps in happy path; edit = one tap on name → inline edit. Forms after capture are where delight dies.

**D4 — Auth: capture-first, Google OAuth + passkeys (Better Auth), handles at signup.** Anyone can capture with zero account; sign-in gate is at "keep it." Captured stickers survive signup. Browsing requires no account.

**D5 — Feed: one mixed feed (canonical stickers + capture events + arrangements), Depop-style grid. Two leaderboards: collectors, stickers.** Catalog tab = browsable canonical list, doubles as sticker hall-of-fame. Likes on everything. Super clean pill-line UI.

**D6 — Arranger: photoreal.** As-real-as-possible MacBook on real 2D environments (desk scenes; more environments stretch). Free drag/rotate/scale, layering, no grid snap, edge collision. AI estimates real sticker size; calibration trick: hold sticker to screen, match with slider (screen PPI known). Multiple named arrangements, one "main" on profile, each with share URL + og-image. **Draft with anyone's stickers; publish only what you own** (drafts double as wantlists). Foil: manual flag + preset holo materials with gyro/pointer-driven shimmer (Pokémon-cards-CSS style); auto-detection stretch.

**D7 — Public by default, AI post-moderation.** Raw frames discarded after processing (24h debug window). Cutouts/collections/profiles public (per-sticker private toggle exists). No pre-moderation; AI model flags gross/spam/ads on upload. Feed heavily boosts organic collector behavior, down-ranks commercial/advertiser smell.

**D8 — Growth: scan-your-lid is the loop.** See `growth-playbook.md`.

**D9 — Onboarding is the most important flow.** See `ux-principles.md` for the beat-by-beat spec. Includes desktop→phone QR handoff with realtime appearance of stickers on desktop.

**D10 — Phasing.** Phase 1 (kill-test build): capture end-to-end at full polish + library + twin auto-build + share card + auth + **canonical matching**. No feed/leaderboards/profiles. Desktop QR sync may trail first mobile build. Phase 2: feed, catalog, leaderboards, profiles, likes, moderation, seeded catalog. Phase 3 (stretch): AI layout suggestions, sticker referrals, auto-foil, real-size calibration, more environments, SwiftUI.

**D11 — Kill test.** See `kill-test.md`. Q11 criteria approved.

**D12 — Name: stickerbook.** Domain stickerbook.ink verified available (2026-07-04), not yet purchased. Interim: stickers.keller.cv. Design: the "slaps" mockup direction wearing stickerbook branding (`mockups/final-stickerbook.html`).

**D13 — iOS haptics: garnish, not pillar.** Verified on user's device: only single light ticks via overlaid native switch on real taps. Use for shutter + accept taps. No async/pattern haptics. Android best-effort only; iOS Safari is the mobile target.
