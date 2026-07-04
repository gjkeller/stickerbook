---
summary: The visual system. Canonical reference mockup is mockups/final-stickerbook.html.
read_when:
  - Building any UI
type: prescriptive
---

# design language

Chosen direction (user-picked from 5 variants): the "slaps"/Depop-loud design wearing **stickerbook** branding. Canonical artifact: `mockups/final-stickerbook.html` — when in doubt, match it.

## Voice & brand
- Wordmark: `stickerbook.` lowercase, bold, red trailing dot.
- Copy voice: lowercase, confident, slightly unhinged. Flagship line: "your lid is a gallery. act like it."
- ICP is tech people — reference their world (lids, ships, conf swag), never explain it.

## Type
- Display: Archivo 900 (or Inter Tight 900), lowercase headlines, tight tracking.
- Body/UI: Inter 400/500.
- Accent handwritten: Caveat, used sparingly (one annotation per view max — e.g. "takes ~8 seconds!").

## Palette
- Base: white `#FFFFFF`; ink `#17171A`.
- Brash primaries, used confidently: red `#FF2300`, green `#00C46A`, purple `#8B5CF6`, yellow `#FFD500`.
- Loudness comes from color + type + marquee; layout stays disciplined and grid-clean.

## Components
- Chrome: clean pills everywhere (buttons, chips, filters), chunky offset shadows (`2-4px solid ink`), radius 9999 on controls, 12–16px on cards.
- Marquee ticker bar on yellow (`fresh peels ★ rare finds ★ first owners ★`).
- Feed: dense square-ish masonry, Depop-style. Tags capped at 5, high-signal.
- Stickers rendered as die-cuts: white halo edge + soft drop shadow; slight resting tilt on decorative placements, straighten on hover.
- Foil stickers: animated holo gradient, pointer-driven on desktop, gyro-driven on mobile (permission asked as part of a "tilt to inspect" moment).
- MacBook/twin rendering: photoreal — aluminum gradients, edge bevels, ambient occlusion, real 2D desk environments. The one place skeuomorphism goes maximal (the product fantasy), floating clean pill UI above it.

## Motion
- Peel, wobble-settle, trace-outline, shimmer-swap: see `ux-principles.md` choreography. Springy cubic-bezier, 150–400ms for UI, longer only for ceremony beats.
- `prefers-reduced-motion` respected everywhere.

## Never
- Never lorem ipsum, never generic SaaS gradients-on-navy, never title-case marketing headlines, never spinners where choreography is possible.
