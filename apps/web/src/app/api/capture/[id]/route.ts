import { getBatch } from "@/lib/capture/store";

export const runtime = "nodejs";

/**
 * GET /api/capture/[id] — status polling for the capture ceremony.
 *
 * Returns the batch with per-sticker states so the client advances beats on
 * REAL pipeline events:
 *   batch.status:  uploaded -> detecting -> cutting -> done | failed
 *   sticker.state: detected -> done | failed  (cutoutUrl set on done)
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const batch = await getBatch(id);
  if (!batch) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  return Response.json(
    {
      id: batch.id,
      status: batch.status,
      error: batch.error,
      sourceDims: batch.sourceDims,
      stickers: batch.stickers.map((s) => ({
        index: s.index,
        name: s.name,
        confidence: s.confidence,
        state: s.state,
        cutoutUrl: s.cutoutUrl,
        position: s.position,
        provider: s.provider,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
