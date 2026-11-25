import { NextResponse } from "next/server";
import { z } from "zod";
import { VISION_MODEL, isOpenAIConfigured } from "@/lib/ai/openai";
import { audienceRules } from "@/lib/ai/stylist";
import { kindScore, verdictFor, type LookRating } from "@/lib/ai/rating";
import { requireUser } from "@/lib/supabase/api-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 45;

const bodySchema = z.object({
  image: z.string().max(8_000_000).refine((s) => s.startsWith("data:image/"), "Must be a data URL"),
  audience: z.enum(["hijab", "modest", "women", "men"]).default("hijab"),
  about: z.string().max(400).optional(),
  occasion: z.string().max(40).optional(),
  name: z.string().max(60).optional(),
});

const aiSchema = z.object({
  isOutfit: z.boolean(),
  score: z.number().min(0).max(100),
  headline: z.string().max(160),
  strengths: z.array(z.string().max(160)).max(4),
  tweaks: z.array(z.object({ tip: z.string().max(180), why: z.string().max(180).optional() })).max(4),
  coverageNote: z.string().max(220).nullable().optional(),
});

function prompt(b: z.infer<typeof bodySchema>) {
  return [
    "You are RR AI Stylist, a warm, encouraging personal stylist. Rate the outfit in this photo.",
    "Judge only the clothes and styling: color harmony, proportions and fit of the garments, cohesion, occasion-appropriateness, accessories, polish.",
    "NEVER comment on the person's body, weight, face, skin or attractiveness. Never be harsh, sarcastic or rude.",
    "Tone: like a supportive best friend who happens to be a pro stylist. Start from what works.",
    "Write tweaks as friendly invitations ('Try…', 'A … would look amazing'), max 3, each small and doable, ideally using common wardrobe pieces.",
    "Score honestly from 0–100 (60 = fine, 75 = good, 85+ = excellent).",
    ...audienceRules(b.audience),
    "If the look doesn't meet these rules, do not lecture: put one gentle, positive suggestion in coverageNote (e.g. 'A longline cardigan would make this hijab-ready and even more elegant').",
    b.about ? `About the wearer (to tailor advice, never to judge): ${b.about}.` : "",
    b.occasion ? `They're dressing for: ${b.occasion}.` : "",
    "If the photo doesn't show an outfit, set isOutfit=false.",
    'Reply ONLY with JSON: {"isOutfit": boolean, "score": number, "headline": "one upbeat sentence", "strengths": ["…"], "tweaks": [{"tip": "…", "why": "…"}], "coverageNote": string|null}',
  ]
    .filter(Boolean)
    .join("\n");
}

/** AI outfit rating. Returns { available:false, reason } when the AI can't run, so the app can rate on-device. */
export async function POST(req: Request) {
  const denied = await requireUser();
  if (denied) return denied;
  if (!isOpenAIConfigured()) return NextResponse.json({ available: false, reason: "no-key" });
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(40_000),
      body: JSON.stringify({
        model: VISION_MODEL,
        temperature: 0.4,
        max_tokens: 600,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: prompt(parsed.data) },
          { role: "user", content: [{ type: "text", text: "Rate my outfit, please." }, { type: "image_url", image_url: { url: parsed.data.image, detail: "low" } }] },
        ],
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { choices?: { message?: { content?: string } }[]; error?: { code?: string; message?: string } };
    if (!res.ok) {
      const code = `${json.error?.code ?? ""} ${json.error?.message ?? ""}`;
      console.error("[stylist/rate]", res.status, code);
      return NextResponse.json({ available: false, reason: res.status === 429 && /quota|credit|billing/i.test(code) ? "quota" : res.status === 429 ? "rate-limit" : "error" });
    }
    const out = aiSchema.safeParse(JSON.parse(json.choices?.[0]?.message?.content ?? "{}"));
    if (!out.success) return NextResponse.json({ available: false, reason: "error" });
    if (!out.data.isOutfit) return NextResponse.json({ available: true, notOutfit: true });
    const score = kindScore(out.data.score);
    const rating: LookRating = {
      score,
      verdict: verdictFor(score),
      headline: out.data.headline,
      strengths: out.data.strengths.slice(0, 3),
      tweaks: out.data.tweaks.slice(0, 3),
      coverageNote: out.data.coverageNote ?? null,
      engine: "ai",
    };
    return NextResponse.json({ available: true, rating });
  } catch (err) {
    console.error("[stylist/rate]", err);
    return NextResponse.json({ available: false, reason: (err as Error)?.name === "TimeoutError" ? "timeout" : "error" });
  }
}
