import { NextResponse } from "next/server";
import { z } from "zod";
import { isOpenAIConfigured } from "@/lib/ai/openai";
import { audienceRules } from "@/lib/ai/stylist";
import { requireUser } from "@/lib/supabase/api-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";
const IMAGE_QUALITY = (process.env.OPENAI_IMAGE_QUALITY as "low" | "medium" | "high" | undefined) || "medium";

const dataUrl = z.string().max(9_000_000).refine((s) => s.startsWith("data:image/"), "Must be a data URL");
const schema = z.object({
  person: dataUrl,
  /** Photos of the actual pieces (up to 4). Pieces without a photo are described in `pieces`. */
  garments: z.array(dataUrl).max(4).default([]),
  pieces: z.array(z.string().max(120)).min(1).max(12),
  audience: z.enum(["hijab", "modest", "women", "men"]).default("hijab"),
  about: z.string().max(600).optional(),
});

function toBlob(url: string) {
  const [, meta, b64] = url.match(/^data:(image\/[a-z+]+);base64,(.*)$/) ?? [];
  if (!b64) throw new Error("Invalid image");
  return { blob: new Blob([Buffer.from(b64, "base64")], { type: meta }), name: meta === "image/png" ? "img.png" : "img.jpg" };
}

function prompt(b: z.infer<typeof schema>) {
  return [
    "Virtual try-on. Image 1 is a photo of the person. The other images (if any) show clothing pieces from their wardrobe.",
    `Create a realistic, full-length fashion photo of the SAME person from image 1 wearing exactly this outfit: ${b.pieces.join("; ")}.`,
    "Keep their face, identity, skin tone, hair/hijab, body shape and proportions exactly the same — do not slim, enlarge, beautify or change the body.",
    "Reproduce each piece faithfully: same colors, prints, fabric and cut as in its photo or description. Pieces should look neatly pressed and well-fitted.",
    "Natural standing pose, full body head to shoes visible, soft studio light, plain light background. Tasteful and respectful.",
    ...audienceRules(b.audience),
    b.audience === "hijab" ? "The hijab must fully cover the hair, ears and neck in the result." : "",
    b.about ? `About the person: ${b.about}.` : "",
    "No text, no watermark, no extra people.",
  ]
    .filter(Boolean)
    .join("\n");
}

/** AI photo try-on: the user's own reference photo + their pieces → a photo of them wearing the look. */
export async function POST(req: Request) {
  const denied = await requireUser();
  if (denied) return denied;
  if (!isOpenAIConfigured()) return NextResponse.json({ image: null, reason: "no-key" });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const form = new FormData();
  form.append("model", IMAGE_MODEL);
  for (const url of [parsed.data.person, ...parsed.data.garments]) {
    const { blob, name } = toBlob(url);
    form.append("image[]", blob, name);
  }
  form.append("prompt", prompt(parsed.data));
  form.append("size", "1024x1536");
  form.append("quality", IMAGE_QUALITY);
  form.append("n", "1");
  if (IMAGE_MODEL.startsWith("gpt-image")) form.append("input_fidelity", "high");

  try {
    const res = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: form,
      signal: AbortSignal.timeout((maxDuration - 3) * 1000),
    });
    const json = (await res.json().catch(() => ({}))) as { data?: { b64_json?: string }[]; error?: { code?: string; type?: string; message?: string } };
    if (!res.ok) {
      const code = `${json.error?.code ?? json.error?.type ?? ""} ${json.error?.message ?? ""}`;
      console.error("[stylist/try-on]", res.status, code);
      const reason = res.status === 429 && /quota|credit|billing/i.test(code) ? "quota" : res.status === 429 ? "rate-limit" : res.status === 400 && /moderation|safety|content_policy/i.test(code) ? "rejected" : "error";
      return NextResponse.json({ image: null, reason });
    }
    const out = json.data?.[0]?.b64_json;
    return NextResponse.json(out ? { image: `data:image/png;base64,${out}` } : { image: null, reason: "error" });
  } catch (err) {
    console.error("[stylist/try-on]", err);
    return NextResponse.json({ image: null, reason: (err as Error)?.name === "TimeoutError" ? "timeout" : "error" });
  }
}
