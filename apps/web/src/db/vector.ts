import { customType } from "drizzle-orm/pg-core";

/**
 * pgvector column type for CLIP-style embeddings used in canonical matching
 * (docs/descriptive/data-model.md → matching flow; architecture.md → pgvector on Neon).
 *
 * Stored as Postgres `vector(N)` (requires `CREATE EXTENSION vector`). We read/write
 * as number[] and (de)serialize to pgvector's `[1,2,3]` text form.
 */
export const vector = customType<{
  data: number[];
  driverData: string;
  config: { dimensions: number };
}>({
  dataType(config) {
    return `vector(${config?.dimensions ?? 768})`;
  },
  toDriver(value: number[]): string {
    return `[${value.join(",")}]`;
  },
  fromDriver(value: string): number[] {
    return value
      .slice(1, -1)
      .split(",")
      .filter((s) => s.length > 0)
      .map(Number);
  },
});
