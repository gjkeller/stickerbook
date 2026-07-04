/**
 * Drizzle schema — the mirror of docs/descriptive/data-model.md.
 * Any drift between this file and that doc is a doc bug (per AGENTS.md).
 *
 * Sticker CLIP embedding dimension. 768 = a common CLIP/SigLIP output size;
 * revisit when the embedding model in architecture.md is finalized.
 */
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { vector } from "./vector";

export const EMBEDDING_DIM = 768;

// ---------------------------------------------------------------------------
// Better Auth tables
// Field shapes follow Better Auth's core + passkey plugin schema. `user` also
// carries our app-specific columns (handle, avatar_key) per data-model.md.
// ---------------------------------------------------------------------------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  // App-specific (data-model.md → users):
  handle: text("handle").unique(),
  avatarKey: text("avatar_key"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  idToken: text("id_token"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Better Auth passkey plugin table.
export const passkey = pgTable("passkey", {
  id: text("id").primaryKey(),
  name: text("name"),
  publicKey: text("public_key").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  credentialID: text("credential_id").notNull(),
  counter: integer("counter").notNull(),
  deviceType: text("device_type").notNull(),
  backedUp: boolean("backed_up").notNull(),
  transports: text("transports"),
  aaguid: text("aaguid"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ---------------------------------------------------------------------------
// Domain enums
// ---------------------------------------------------------------------------

export const captureStatus = pgEnum("capture_status", [
  "uploaded",
  "segmented",
  "polished",
  "failed",
]);

export const moderationStatus = pgEnum("moderation_status", [
  "ok",
  "flagged",
  "removed",
]);

export const environmentKind = pgEnum("environment_kind", [
  "desk",
  "cafe",
  "studio",
  "plain",
]);

// ---------------------------------------------------------------------------
// Core split (D1): canonical designs vs. per-user instances
// ---------------------------------------------------------------------------

export const canonicalStickers = pgTable(
  "canonical_stickers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    tags: text("tags").array().notNull().default([]),
    colors: text("colors").array().notNull().default([]),
    company: text("company"),
    foil: boolean("foil").notNull().default(false),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIM }),
    // First-owner badge stays claimable while null (seeded rows).
    firstOwnerCaptureId: uuid("first_owner_capture_id"),
    captureCount: integer("capture_count").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("canonical_tags_idx").on(t.tags)],
);

// A single lid scan → one batch of captures.
export const captureBatches = pgTable("capture_batches", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  sourcePhotoDims: jsonb("source_photo_dims").$type<{ w: number; h: number }>(),
  // [{ capture_id, x, y, rotation, scale }] — drives twin auto-build (D9).
  stickerPositions: jsonb("sticker_positions")
    .$type<
      Array<{
        captureId: string;
        x: number;
        y: number;
        rotation: number;
        scale: number;
      }>
    >()
    .notNull()
    .default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// One row per user capture (an instance of a canonical design).
export const captures = pgTable(
  "captures",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Nullable until matched/confirmed against a canonical design.
    canonicalId: uuid("canonical_id").references(() => canonicalStickers.id, {
      onDelete: "set null",
    }),
    sourceBatchId: uuid("source_batch_id").references(() => captureBatches.id, {
      onDelete: "set null",
    }),
    rawKey: text("raw_key"), // R2, 24h TTL (raw/ prefix lifecycle rule)
    cutoutKey: text("cutout_key"), // BiRefNet die-cut PNG
    polishedKey: text("polished_key"), // Gemini-polished final PNG
    status: captureStatus("status").notNull().default("uploaded"),
    aiName: text("ai_name"),
    aiMeta: jsonb("ai_meta").$type<Record<string, unknown>>(),
    isPrivate: boolean("is_private").notNull().default(false),
    moderation: moderationStatus("moderation").notNull().default("ok"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("captures_user_idx").on(t.userId),
    index("captures_canonical_idx").on(t.canonicalId),
    index("captures_batch_idx").on(t.sourceBatchId),
  ],
);

// ---------------------------------------------------------------------------
// Arrangements (the virtual twin / lid gallery)
// ---------------------------------------------------------------------------

export const arrangements = pgTable(
  "arrangements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    isMain: boolean("is_main").notNull().default(false),
    environment: environmentKind("environment").notNull().default("desk"),
    lidColor: text("lid_color"),
    published: boolean("published").notNull().default(false),
    ogImageKey: text("og_image_key"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("arrangements_user_idx").on(t.userId)],
);

export const arrangementItems = pgTable(
  "arrangement_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    arrangementId: uuid("arrangement_id")
      .notNull()
      .references(() => arrangements.id, { onDelete: "cascade" }),
    // Drafts may reference an un-owned canonical; publish validates ownership (D6).
    captureId: uuid("capture_id").references(() => captures.id, {
      onDelete: "cascade",
    }),
    canonicalId: uuid("canonical_id").references(() => canonicalStickers.id, {
      onDelete: "set null",
    }),
    x: real("x").notNull().default(0),
    y: real("y").notNull().default(0),
    rotation: real("rotation").notNull().default(0),
    scale: real("scale").notNull().default(1),
    z: integer("z").notNull().default(0),
  },
  (t) => [index("arrangement_items_arr_idx").on(t.arrangementId)],
);

// Cross-reference the first-owner FK now that captures exists.
// (Kept as a plain column above to avoid a circular table reference; the
// relation is enforced in application logic during matching.)

// Re-export a barrel of every table for the auth adapter + queries.
export const schema = {
  user,
  session,
  account,
  verification,
  passkey,
  canonicalStickers,
  captureBatches,
  captures,
  arrangements,
  arrangementItems,
};
