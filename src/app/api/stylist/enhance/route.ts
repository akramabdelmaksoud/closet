import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/api-auth";
import { z } from "zod";
import { isOpenAIConfigured } from "@/lib/ai/openai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Image edits take ~20–50s. 60s is the Vercel Hobby ceiling; raise on Pro if you switch quality to "high".
export const maxDuration = 60;

const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";
const IMAGE_QUALITY = (process.env.OPENAI_IMAGE_QUALITY as "low" | "medium" | "high" | undefined) || "medium";

const schema = z.object({
  image: z.string().max(12_000_000).refine((s) => s.startsWith("data:image/"), "Must be a data URL"),
  hint: z.string().max(120).optional(),
  /** Category slot, so each kind of piece is presented the way a boutique would shoot it. */
  slot: z.string().max(20).optional(),
});

export type PressFailure = "no-key" | "quota" | "rate-limit" | "timeout" | "rejected" | "error";

/** How a luxury e-commerce studio would present each kind of piece. */
function presentation(slot?: string, hint?: string) {
  switch (slot) {
    case "hijab":
    case "scarf":
      return "Show the scarf neatly folded into a crisp rectangle with one soft, smooth drape of fabric falling from it, as a premium flat-lay. Fabric perfectly smooth, edges straight and aligned.";
    case "shoes":
      return "Show the pair side by side at a three-quarter angle, clean and polished, laces (if any) neatly tied, as in a luxury shoe catalogue.";
    case "bag":
      return "Show the bag standing upright, front-facing, filled out to its natural shape, handles/strap neatly arranged, as in a luxury leather-goods catalogue.";
    case "jewelry":
    case "watch":
    case "fragrance":
    case "eyewear":
    case "belt":
      return "Show it as a refined product close-up, centered, polished, neatly arranged.";
    case "bottom":
      return "Show it on an invisible ghost mannequin (or a perfectly symmetrical flat-lay) at full length, legs/hem hanging straight, pleats and creases sharp where the design has them.";
    default:
      return `Show it on an invisible ghost mannequin, front-facing and symmetrical, full length, ${hint?.match(/dress|abaya|coat|cardigan|shirt|blouse|sweater|top|jacket|blazer/i) ? "sleeves hanging straight and smooth, collar and placket crisp, hem even" : "neatly shaped"}.`;
  }
}

const PROMPT = (hint?: string, slot?: string) =>
  [
    `Turn this casual photo into a professional luxury e-commerce product photo of the EXACT same ${hint || "garment or accessory"}.`,
    "Keep the identical item: same color and shade, fabric, texture, print/pattern, cut, length, sleeves, buttons, embroidery and hardware. Do not redesign, recolor or restyle it.",
    "Make it look freshly steamed and ironed: remove every wrinkle, crease, fold mark, lint and stray thread; fabric lies perfectly smooth and the shape is crisp, tidy and symmetrical.",
    presentation(slot, hint),
    "The whole item is fully visible and centered with even margins. Plain seamless soft white studio background, soft diffused lighting, a subtle natural shadow.",
    "Remove any person, body, face, hands, hanger, mannequin stand, tags, clutter and text — only the item itself.",
  ].join(" ");

/**
 * AI "press & style": turns a casual photo into a clean, ironed studio shot.
 * Uses native fetch (fast, clear errors). Always 200 with { available, image, reason } so the
 * client can tell the user exactly why ironing didn't happen.
 */
export async function POST(req: Request) {
  const denied = await requireUser();
  if (denied) return denied;
  if (!isOpenAIConfigured()) return NextResponse.json({ available: false, image: null, reason: "no-key" satisfies PressFailure });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid image" }, { status: 400 });

  const [, meta, b64] = parsed.data.image.match(/^data:(image\/[a-z+]+);base64,(.*)$/) ?? [];
  if (!b64) return NextResponse.json({ error: "Invalid image" }, { status: 400 });

  const form = new FormData();
  form.append("model", IMAGE_MODEL);
  form.append("image", new Blob([Buffer.from(b64, "base64")], { type: meta }), meta === "image/png" ? "piece.png" : "piece.jpg");
  form.append("prompt", PROMPT(parsed.data.hint, parsed.data.slot));
  form.append("size", "1024x1536");
  form.append("quality", IMAGE_QUALITY);
  form.append("n", "1");
  // Keep the real garment's details (gpt-image-1 family).
  if (IMAGE_MODEL.startsWith("gpt-image")) form.append("input_fidelity", "high");

  const fail = (reason: PressFailure, detail?: string) => {
    console.error("[stylist/enhance]", reason, detail ?? "");
    return NextResponse.json({ available: true, image: null, reason });
  };

  try {
    const res = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: form,
      signal: AbortSignal.timeout((maxDuration - 3) * 1000),
    });
    const json = (await res.json().catch(() => ({}))) as { data?: { b64_json?: string }[]; error?: { code?: string; type?: string; message?: string } };
    if (!res.ok) {
      const code = json.error?.code ?? json.error?.type ?? "";
      if (res.status === 429 && /quota|credit|billing/i.test(code + (json.error?.message ?? ""))) return fail("quota", code);
      if (res.status === 429) return fail("rate-limit", code);
      if (res.status === 400 && /moderation|safety|content_policy/i.test(code + (json.error?.message ?? ""))) return fail("rejected", code);
      return fail("error", `${res.status} ${code} ${json.error?.message ?? ""}`);
    }
    const out = json.data?.[0]?.b64_json;
    if (!out) return fail("error", "empty response");
    return NextResponse.json({ available: true, image: `data:image/png;base64,${out}` });
  } catch (err) {
    const name = (err as Error)?.name;
    return fail(name === "TimeoutError" || name === "AbortError" ? "timeout" : "error", String(err));
  }
}
