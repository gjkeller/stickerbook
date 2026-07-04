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
- **Sign: agents drift into orchestration** — Spawning a research subagent → tell it explicitly it is the researcher, not a coordinator; otherwise it may stop early "waiting" for phantom sub-work.
