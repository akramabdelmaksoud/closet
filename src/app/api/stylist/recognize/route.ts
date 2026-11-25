import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/api-auth";
import { z } from "zod";
import { CATEGORIES } from "@/lib/constants/categories";
import { PATTERNS, STYLE_TYPES } from "@/lib/constants/styles";
import { VISION_MODEL, getOpenAI, isOpenAIConfigured } from "@/lib/ai/openai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  image: z
    .string()
    .max(8_000_000)
    .refine((s) => s.startsWith("data:image/") || s.startsWith("https://"), "Must be a data URL or https URL"),
});

const resultSchema = z.object({
  name: z.string().max(80),
  category: z.string(),
  colors: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).max(4),
  pattern: z.enum(["solid", "striped", "checked", "floral", "printed", "textured"]),
  styles: z.array(z.string()).max(3),
  seasons: z.array(z.enum(["spring", "summer", "autumn", "winter", "all"])).max(4),
  tags: z.array(z.string().max(24)).max(6),
});

/** AI garment recognition. Returns { available: false } when no vision model is configured. */
export async function POST(req: Request) {
  const denied = await requireUser();
  if (denied) return denied;
  if (!isOpenAIConfigured()) return NextResponse.json({ available: false });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid image" }, { status: 400 });

  const categories = CATEGORIES.map((c) => c.slug).join(", ");
  const styles = STYLE_TYPES.map((s) => s.key).join(", ");
  const patterns = PATTERNS.map((p) => p.key).join(", ");

  try {
    const res = await getOpenAI().chat.completions.create({
      model: VISION_MODEL,
      temperature: 0.2,
      max_tokens: 300,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a luxury fashion cataloguer. Identify the single main garment or accessory in the photo. " +
            `Respond with JSON: {"name": elegant short product name, "category": one of [${categories}], ` +
            `"colors": up to 4 dominant hex colors of the item (not background), "pattern": one of [${patterns}], ` +
            `"styles": up to 3 of [${styles}], "seasons": subset of [spring, summer, autumn, winter, all], "tags": up to 6 short material/detail tags}.`,
        },
        {
          role: "user",
          content: [
            { type: "text", text: "Catalogue this item." },
            { type: "image_url", image_url: { url: parsed.data.image, detail: "low" } },
          ],
        },
      ],
    });
    const raw = JSON.parse(res.choices[0]?.message?.content ?? "{}");
    const result = resultSchema.safeParse(raw);
    if (!result.success) return NextResponse.json({ available: true, result: null });
    const data = result.data;
    return NextResponse.json({
      available: true,
      result: {
        ...data,
        category: CATEGORIES.some((c) => c.slug === data.category) ? data.category : null,
        styles: data.styles.filter((s) => STYLE_TYPES.some((t) => t.key === s)),
        colors: data.colors.map((c) => c.toUpperCase()),
      },
    });
  } catch (err) {
    console.error("[stylist/recognize]", err);
    return NextResponse.json({ available: true, result: null });
  }
}
