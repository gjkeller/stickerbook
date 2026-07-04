---
summary: Schema. PLANNED — becomes the mirror of drizzle/schema.ts once code exists.
read_when:
  - Touching DB, matching, or capture pipeline
type: descriptive
status: planned
---

# data model

> Status: **planned**. Once implemented, this doc mirrors `drizzle/schema.ts`; drift = doc bug.

## Core split (D1): canonical vs instance
- **canonical_stickers** — one row per real-world sticker design. `id, name, slug, tags[], colors[], company, foil boolean, embedding vector, first_owner_capture_id, capture_count, created_at`. Seeded rows have `first_owner_capture_id = null` (badge stays claimable).
- **captures** (instances) — one row per user capture. `id, user_id, canonical_id (nullable until matched/confirmed), source_batch_id, raw_key (R2, 24h TTL), cutout_key, polished_key, status enum(uploaded|segmented|polished|failed), ai_name, ai_meta jsonb, is_private boolean default false, moderation enum(ok|flagged|removed), created_at`.
- **capture_batches** — one lid scan. `id, user_id, source_photo_dims, sticker_positions jsonb [{capture_id, x, y, rotation, scale}]` ← twin auto-build depends on this (D9).

## Users & arrangements
- **users** — Better Auth tables + `handle unique, avatar_key, created_at`.
- **arrangements** — `id, user_id, name, is_main boolean, environment enum, lid_color, published boolean, og_image_key, created_at`.
- **arrangement_items** — `arrangement_id, capture_id | canonical_id (drafts may reference un-owned canonicals; publish validates ownership per D6), x, y, rotation, scale, z`.

## Phase 2
- **likes** (`user_id, subject_type, subject_id`), **follows**, **feed_events** (capture/arrangement/first-owner events), leaderboard materialized views.

## Matching flow
capture embedding → pgvector cosine vs canonical_stickers → above threshold: auto-link + increment count; below: create new canonical (capturer becomes first owner); borderline: link but mark `ai_meta.match_confidence` for later reconciliation.
