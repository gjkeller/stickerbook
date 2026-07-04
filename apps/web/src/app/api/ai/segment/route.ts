import { hasFal } from "@/env";
import { falSegmenter } from "@/lib/ai/fal";

/**
 * Hello-world segmentation route (foundation proof for step b).
 * Returns mock cutouts until FAL_KEY is set. Body: { imageKey: string }.
 */
export async function POST(req: Request): Promise<Response> {
  let body: { imageKey?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const imageKey = body.imageKey ?? "raw/demo/lid.jpg";
  const result = await falSegmenter.segment(imageKey);
  return Response.json({ configured: hasFal(), ...result });
}
