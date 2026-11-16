import { NextResponse } from "next/server";
import { z } from "zod";
import { generateOutfits } from "@/lib/engine/recommend";
import type { ClothingItem, RecommendationContext } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const item = z.object({
  id: z.string(),
  name: z.string(),
  group: z.string(),
  category: z.string(),
  colors: z.array(z.string()).default([]),
  primaryColor: z.string(),
  pattern: z.string().default("solid"),
  tags: z.array(z.string()).default([]),
  seasons: z.array(z.string()).default(["all"]),
  styles: z.array(z.string()).default([]),
  favorite: z.boolean().default(false),
  wearCount: z.number().default(0),
  createdAt: z.string().default(() => new Date().toISOString()),
});

const schema = z.object({
  items: z.array(item).max(2000),
  context: z.object({
    occasion: z.enum(["everyday", "weekend", "work", "school", "travel", "dinner"]),
    style: z.string().nullable().optional(),
    preferredStyles: z.array(z.string()).optional(),
    anchorId: z.string().nullable().optional(),
    paletteBias: z.array(z.string()).optional(),
    excludeIds: z.array(z.string()).optional(),
    hemisphere: z.enum(["north", "south"]).optional(),
    modest: z.boolean().optional(),
    weather: z
      .object({
        tempC: z.number(),
        feelsLikeC: z.number(),
        highC: z.number(),
        lowC: z.number(),
        code: z.number(),
        condition: z.string(),
        precipitationMm: z.number(),
        precipitationChance: z.number(),
        windKph: z.number(),
        uvIndex: z.number(),
        isDay: z.boolean(),
        location: z.string(),
      })
      .nullable()
      .optional(),
  }),
  count: z.number().min(1).max(12).default(3),
  variety: z.number().min(0).max(1).default(0),
});

/**
 * Stateless outfit generation endpoint — lets mobile clients, cron jobs or
 * integrations use the same engine as the web app. Images are not required.
 */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request", issues: parsed.error.flatten() }, { status: 400 });
  const { items, context, count, variety } = parsed.data;
  const wardrobe = items.map((i) => ({ ...i, images: [] })) as unknown as ClothingItem[];
  const outfits = generateOutfits(wardrobe, { ...context, date: new Date() } as RecommendationContext, { count, variety });
  return NextResponse.json({ outfits, engine: "rr-engine/1", generatedAt: new Date().toISOString() });
}
