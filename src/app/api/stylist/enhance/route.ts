import { NextResponse } from "next/server";
import { toFile } from "openai";
import { z } from "zod";
import { getOpenAI, isOpenAIConfigured } from "@/lib/ai/openai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";

const schema = z.object({
  image: z.string().max(12_000_000).refine((s) => s.startsWith("data:image/"), "Must be a data URL"),
  hint: z.string().max(120).optional(),
});

const PROMPT = (hint?: string) =>
  [
    `Professional luxury e-commerce product photo of the exact same ${hint || "garment or accessory"} shown in the input image.`,
    "Keep the identical item: same color, fabric, texture, pattern, cut, buttons, hardware and logos-free details — do not redesign it.",
    "Make it look freshly steamed and pressed: remove all wrinkles and creases, neat symmetrical folds, straight seams.",
    "Present it neatly, centered, front-facing, fully visible, as a ghost-mannequin or tidy flat-lay.",
    "Seamless soft white-to-pearl studio background, soft diffused lighting, subtle natural contact shadow.",
    "No people, no hands, no hangers, no text, no props.",
  ].join(" ");

/**
 * AI "press & style": turns a casual photo into a clean, ironed studio shot.
 * Returns { available: false } when no OpenAI key is configured (the client then
 * uses the on-device studio cleanup instead).
 */
export async function POST(req: Request) {
  if (!isOpenAIConfigured()) return NextResponse.json({ available: false });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid image" }, { status: 400 });

  try {
    const [, meta, b64] = parsed.data.image.match(/^data:(image\/[a-z+]+);base64,(.*)$/) ?? [];
    if (!b64) return NextResponse.json({ error: "Invalid image" }, { status: 400 });
    const file = await toFile(Buffer.from(b64, "base64"), meta === "image/png" ? "piece.png" : "piece.jpg", { type: meta });
    const result = await getOpenAI().images.edit({
      model: IMAGE_MODEL,
      image: file,
      prompt: PROMPT(parsed.data.hint),
      size: "1024x1536",
      quality: "medium",
      n: 1,
      // Preserve the real garment's details as closely as possible.
      ...({ input_fidelity: "high" } as Record<string, unknown>),
    } as Parameters<ReturnType<typeof getOpenAI>["images"]["edit"]>[0]);
    const out = result.data?.[0]?.b64_json;
    if (!out) return NextResponse.json({ available: true, image: null });
    return NextResponse.json({ available: true, image: `data:image/png;base64,${out}` });
  } catch (err) {
    console.error("[stylist/enhance]", err);
    return NextResponse.json({ available: true, image: null });
  }
}
