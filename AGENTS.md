# stickerbook — agent guide

Catalog every sticker on your laptop lid. Phone camera → AI die-cut → library → virtual twin of your lid → social catalog. Domain: stickerbook.ink (unpurchased), interim stickers.keller.cv.

## Reading protocol (every session)
1. This file.
2. `docs/index.md` — doc lookup table. Read frontmatter (`summary`, `read_when`) to decide what to open; skip docs whose `read_when` doesn't match your task.
3. Your workstream in `instructions/` if assigned.
4. `docs/conventions.md` — signs (guardrails from past failures).

## The prescriptive / descriptive split (HARD RULE)
Every doc in `docs/` has frontmatter `type: prescriptive | descriptive`.

- **prescriptive** (`docs/prescriptive/`): opinions, decisions, principles that SHAPE the app. They do not change when implementation changes. **Agents must never edit these.** If implementation reality conflicts with a prescriptive doc, stop and surface the conflict to the user; propose a change, only the user approves/applies it.
- **descriptive** (`docs/descriptive/`): mirror of the code. A descriptive doc that disagrees with code is a bug in the doc — fix it **in the same commit** as the code change. Frontmatter `status: planned | live` per section or doc; flip `planned → live` as you implement.

## Task discipline
- Workstream tasks in `instructions/*.md` are checklists. A task may be checked `[x]` only with **proof** (commit SHA, test output, screenshot path, curl result) noted inline. Parent tasks complete only when all children are.
- When a workstream finishes, set its frontmatter `status: complete`.
- Something failed and you learned a rule? Add a sign to `docs/conventions.md`.

## Commands
- Mockup server: `python3 -m http.server 4747` from `mockups/` (phone preview: http://<lan-ip>:4747/).
- No app scaffold yet — see `instructions/01-foundation.md`.

## Non-negotiables (from prescriptive docs; details there)
- Capture flow satisfaction is the whole ballgame (`ux-principles.md`). iOS Safari is the primary mobile target; Android is best-effort.
- Cost ceiling ~$0/mo idle; AI touch-up is the only real per-use cost (`ops.md`).
- Never serve images through Vercel's image optimizer — straight from R2.
- Everything public by default; no pre-moderation; AI post-moderation.
