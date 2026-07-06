import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { captureBatches, captures, user } from "@/db/schema";
import { hasDatabase } from "@/env";

/**
 * Capture batch state store.
 *
 * Prefers Postgres (captures / capture_batches) so state survives across
 * serverless instances (per instructions/02-capture.md). Falls back to an
 * in-memory map when DATABASE_URL is absent, so the app still boots and the
 * flow can be exercised with zero creds (foundation requirement).
 *
 * A batch holds N per-sticker items, each advancing through:
 *   detected -> cut -> done   (or -> failed)
 * The client polls the batch and drives ceremony beats off these transitions.
 */

export type StickerState = "detected" | "cut" | "done" | "failed";

export interface StickerItem {
  index: number;
  name: string;
  confidence: number;
  state: StickerState;
  cutoutUrl: string | null;
  cutoutKey: string | null;
  /** Normalized position in the source frame + resting tilt (twin auto-build). */
  position: { x: number; y: number; width: number; height: number; rotation: number } | null;
  provider: string | null;
}

export type BatchStatus = "uploaded" | "detecting" | "cutting" | "done" | "failed";

export interface Batch {
  id: string;
  status: BatchStatus;
  error: string | null;
  rawKey: string;
  sourceDims: { w: number; h: number } | null;
  stickers: StickerItem[];
  createdAt: number;
}

// --- in-memory fallback -----------------------------------------------------
const mem = new Map<string, Batch>();

// --- demo user (until Better Auth session wiring lands) ---------------------
const DEMO_USER_ID = "demo-anon";
let demoUserEnsured = false;

async function ensureDemoUser(): Promise<string> {
  if (!hasDatabase()) return DEMO_USER_ID;
  if (demoUserEnsured) return DEMO_USER_ID;
  const db = getDb();
  const existing = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, DEMO_USER_ID))
    .limit(1);
  if (existing.length === 0) {
    await db
      .insert(user)
      .values({
        id: DEMO_USER_ID,
        name: "anon peeler",
        email: "anon@stickerbook.local",
        emailVerified: false,
      })
      .onConflictDoNothing();
  }
  demoUserEnsured = true;
  return DEMO_USER_ID;
}

/** Create a batch row (uploaded) and return its id. */
export async function createBatch(rawKey: string): Promise<string> {
  if (!hasDatabase()) {
    const id = crypto.randomUUID();
    mem.set(id, {
      id,
      status: "uploaded",
      error: null,
      rawKey,
      sourceDims: null,
      stickers: [],
      createdAt: Date.now(),
    });
    return id;
  }
  const userId = await ensureDemoUser();
  const db = getDb();
  const [batch] = await db
    .insert(captureBatches)
    .values({ userId, stickerPositions: [] })
    .returning({ id: captureBatches.id });
  // Track the raw key + rolling status on a placeholder capture row per batch
  // via aiMeta on the batch is not available; we store batch-level state on a
  // single "control" capture row keyed by the batch (status + rawKey there).
  await db.insert(captures).values({
    id: batch.id, // reuse batch id as the control row id for easy lookup
    userId,
    sourceBatchId: batch.id,
    rawKey,
    status: "uploaded",
    aiMeta: { control: true, batchStatus: "uploaded" } as Record<string, unknown>,
  });
  return batch.id;
}

/** Set the whole-batch status / error. */
export async function setBatchStatus(
  id: string,
  status: BatchStatus,
  opts: { error?: string; sourceDims?: { w: number; h: number } } = {},
): Promise<void> {
  if (!hasDatabase()) {
    const b = mem.get(id);
    if (b) {
      b.status = status;
      if (opts.error !== undefined) b.error = opts.error;
      if (opts.sourceDims) b.sourceDims = opts.sourceDims;
    }
    return;
  }
  const db = getDb();
  if (opts.sourceDims) {
    await db
      .update(captureBatches)
      .set({ sourcePhotoDims: opts.sourceDims })
      .where(eq(captureBatches.id, id));
  }
  await db
    .update(captures)
    .set({
      status: status === "failed" ? "failed" : status === "done" ? "polished" : "uploaded",
      aiMeta: {
        control: true,
        batchStatus: status,
        error: opts.error ?? null,
      } as Record<string, unknown>,
    })
    .where(eq(captures.id, id));
}

/** Replace the sticker list for a batch (after detection). */
export async function setStickers(id: string, stickers: StickerItem[]): Promise<void> {
  if (!hasDatabase()) {
    const b = mem.get(id);
    if (b) b.stickers = stickers;
    return;
  }
  const userId = await ensureDemoUser();
  const db = getDb();
  // Insert one capture row per sticker (index encoded in aiMeta).
  for (const s of stickers) {
    await db.insert(captures).values({
      userId,
      sourceBatchId: id,
      aiName: s.name,
      status: "segmented",
      aiMeta: {
        index: s.index,
        state: s.state,
        confidence: s.confidence,
        cutoutUrl: s.cutoutUrl,
        position: s.position,
        provider: s.provider,
      } as Record<string, unknown>,
    });
  }
}

/** Update one sticker item (by index) after its cutout lands. */
export async function updateSticker(
  id: string,
  index: number,
  patch: Partial<StickerItem>,
): Promise<void> {
  if (!hasDatabase()) {
    const b = mem.get(id);
    if (!b) return;
    const it = b.stickers.find((s) => s.index === index);
    if (it) Object.assign(it, patch);
    return;
  }
  const db = getDb();
  const rows = await db
    .select()
    .from(captures)
    .where(eq(captures.sourceBatchId, id));
  const row = rows.find(
    (r) => (r.aiMeta as Record<string, unknown>)?.index === index && !(r.aiMeta as Record<string, unknown>)?.control,
  );
  if (!row) return;
  const meta = { ...(row.aiMeta as Record<string, unknown>) };
  if (patch.state !== undefined) meta.state = patch.state;
  if (patch.cutoutUrl !== undefined) meta.cutoutUrl = patch.cutoutUrl;
  if (patch.position !== undefined) meta.position = patch.position;
  if (patch.provider !== undefined) meta.provider = patch.provider;
  await db
    .update(captures)
    .set({
      aiMeta: meta,
      cutoutKey: patch.cutoutKey ?? row.cutoutKey,
      status: patch.state === "done" ? "polished" : "segmented",
    })
    .where(eq(captures.id, row.id));
}

/** Read the full batch for status polling. */
export async function getBatch(id: string): Promise<Batch | null> {
  if (!hasDatabase()) {
    return mem.get(id) ?? null;
  }
  const db = getDb();
  const rows = await db.select().from(captures).where(eq(captures.sourceBatchId, id));
  if (rows.length === 0) return null;
  const control = rows.find((r) => (r.aiMeta as Record<string, unknown>)?.control);
  const [batchRow] = await db
    .select()
    .from(captureBatches)
    .where(eq(captureBatches.id, id))
    .limit(1);
  const stickers: StickerItem[] = rows
    .filter((r) => !(r.aiMeta as Record<string, unknown>)?.control)
    .map((r) => {
      const m = r.aiMeta as Record<string, unknown>;
      return {
        index: Number(m.index ?? 0),
        name: r.aiName ?? "sticker",
        confidence: Number(m.confidence ?? 0),
        state: (m.state as StickerState) ?? "detected",
        cutoutUrl: (m.cutoutUrl as string | null) ?? null,
        cutoutKey: r.cutoutKey,
        position: (m.position as StickerItem["position"]) ?? null,
        provider: (m.provider as string | null) ?? null,
      };
    })
    .sort((a, b) => a.index - b.index);
  const cm = (control?.aiMeta as Record<string, unknown>) ?? {};
  return {
    id,
    status: (cm.batchStatus as BatchStatus) ?? "uploaded",
    error: (cm.error as string | null) ?? null,
    rawKey: control?.rawKey ?? "",
    sourceDims: (batchRow?.sourcePhotoDims as { w: number; h: number } | null) ?? null,
    stickers,
    createdAt: control?.createdAt?.getTime() ?? Date.now(),
  };
}
