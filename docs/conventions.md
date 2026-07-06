---
summary: Signs — operational guardrails added after observed failures. Grows over time.
read_when:
  - Start of any implementation session
type: descriptive
status: live
---

# conventions / signs

Format: **Sign** — Trigger → Instruction. Add one whenever a failure teaches a rule. Never delete; strike through if obsolete.

- **Sign: RDAP redirects** — Checking domain availability → `curl -sL` (follow redirects) against `rdap.org/domain/<name>`; 404=available, 200=taken. Without `-L` every result is a meaningless 302.
- **Sign: iOS haptics are tap-only** — Designing feedback → One system tick per real finger tap on an overlaid `<input type="checkbox" switch>` (iOS 26.5+). No programmatic patterns, no async haptics. Verified on user's device: only the light tick works. Use sparingly; sound + animation carry the feel.
- **Sign: open URLs for the user with `open`** — Showing the user something in their browser → `open -a "Google Chrome" <url>`. MCP-controlled tabs land in a separate automation window the user may not see.
- **Sign: never demo fake AI on real objects** — Building capture/vision prototypes → simulated detection + mock names test fine on synthetic images but read as BROKEN the moment a real user points them at real stickers (verified 2026-07-05: square crops of table texture labeled "octocat classic"). Choreography can only be evaluated on top of the real pipeline. Wire real inference first, even for prototypes.
- **Sign: agents drift into orchestration** — Spawning a research subagent → tell it explicitly it is the researcher, not a coordinator; otherwise it may stop early "waiting" for phantom sub-work.
- **Sign: Gemini flash bounding boxes are hints, not geometry** — Localizing stickers/objects → `gemini-2.5-flash` `box_2d` output is excellent for detection COUNT + reading names, but its box coordinates are noisy and shift 10–20% of the frame run-to-run (verified 2026-07-05: same photo, "vercel" box y-min 461→680px across 3 calls). Never crop tightly from them. Use a real segmenter (SAM 3 masks) for geometry, or — for the Gemini-image cutout fallback — extract by NAME from the full photo ("extract the sticker that reads VERCEL onto magenta") rather than by box, then chroma-key. Names good, boxes bad.
- **Sign: check vendor balance before designing around a model** — Picking a paid inference vendor (fal.ai etc.) → probe the actual endpoint with the real key FIRST; an exhausted balance returns 403 "User is locked" on every model, which no amount of code fixes. Confirmed 2026-07-05: fal SAM 3 + BiRefNet both locked. Build the integration anyway but have a real (not mock) fallback and surface the blocker to the user.
