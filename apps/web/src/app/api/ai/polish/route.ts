import { hasGemini } from "@/env";
import { geminiPolisher } from "@/lib/ai/gemini";

/**
 * Hello-world polish route (foundation proof for step d).
 * Returns mock metadata until GEMINI_API_KEY is set. Body: { imageKey: string }.
 */
export async function POST(req: Request): Promise<Response> {
  let body: { imageKey?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const imageKey = body.imageKey ?? "cutouts/demo/sticker-1.png";
  const result = await geminiPolisher.polish(imageKey);
  return Response.json({ configured: hasGemini(), ...result });
}
