/**
 * Closet Intelligence — detects missing essentials, over/under-used pieces,
 * color gaps and seasonal gaps.
 */
import { getCategory } from "@/lib/constants/categories";
import type { ClothingItem, Season } from "@/lib/types";
import { hijabCheck, isHijabFriendly } from "./modesty";
import type { Audience } from "@/lib/profile/traits";
import { colorFamily, colorName, hexToHsl, isNeutral, type ColorFamily } from "./color";

export interface Essential {
  key: string;
  label: string;
  why: string;
  owned: boolean;
  match?: ClothingItem;
}

const lightness = (hex: string) => hexToHsl(hex).l;

type EssentialDef = { key: string; label: string; why: string; test: (i: ClothingItem) => boolean };

/** Hijab essentials — every piece suggested here passes the hijab check. */
const HIJAB_ESSENTIALS: { key: string; label: string; why: string; test: (i: ClothingItem) => boolean }[] = [
  { key: "neutral-hijab", label: "Neutral everyday hijab", why: "Ivory, nude or taupe frames the face and goes with every outfit.", test: (i) => i.category === "hijabs" && isNeutral(i.primaryColor) },
  { key: "black-hijab", label: "Black or navy hijab", why: "Sleek, polished and the easiest match for work and evenings.", test: (i) => i.category === "hijabs" && lightness(i.primaryColor) < 0.3 },
  { key: "abaya", label: "Open abaya or long duster", why: "The modest layer that turns any outfit into a covered, elegant look.", test: (i) => i.category === "abayas" || (i.category === "coats" && /long|maxi|duster/i.test(i.name)) },
  { key: "white-shirt", label: "Long-sleeve white shirt", why: "The most versatile top in any wardrobe — loose, opaque and easy to layer.", test: (i) => ["shirts", "blouses"].includes(i.category) && lightness(i.primaryColor) > 0.86 },
  { key: "neutral-blazer", label: "Neutral longline blazer", why: "Instantly elevates maxi skirts, dresses and knits.", test: (i) => i.category === "blazers" && isNeutral(i.primaryColor) },
  { key: "wide-trousers", label: "Wide-leg trousers", why: "Loose, full-length and the backbone of polished modest dressing.", test: (i) => i.category === "trousers" },
  { key: "maxi-skirt", label: "Maxi skirt", why: "Flowing, full-length and endlessly versatile.", test: (i) => i.category === "skirts" && isHijabFriendly(i) && /maxi|long|floor|ankle/i.test([i.name, ...i.tags].join(" ")) },
  { key: "maxi-dress", label: "Long-sleeve maxi dress", why: "Your answer to every last-minute invitation.", test: (i) => i.category === "dresses" && isHijabFriendly(i) && !hijabCheck(i).needs.length },
  { key: "knit", label: "Long cardigan or fine knit", why: "Layering that covers and keeps you warm three seasons a year.", test: (i) => i.category === "sweaters" || i.category === "cardigans" },
  { key: "coat", label: "Timeless long coat or trench", why: "The first thing people see from October to March.", test: (i) => i.category === "coats" },
  { key: "white-sneakers", label: "Clean white sneakers", why: "Modern ease with maxi skirts and abayas alike.", test: (i) => i.category === "sneakers" && lightness(i.primaryColor) > 0.8 },
  { key: "everyday-bag", label: "Structured everyday bag", why: "Finishes the look and carries the day.", test: (i) => i.category === "bags" },
];

/** Modest (no hijab): the hijab list minus the hijabs themselves. */
const MODEST_ESSENTIALS: EssentialDef[] = HIJAB_ESSENTIALS.filter((e) => !e.key.endsWith("hijab"));

const WOMEN_ESSENTIALS: EssentialDef[] = [
  { key: "white-shirt", label: "Crisp white shirt", why: "The most versatile top in any wardrobe.", test: (i) => ["shirts", "blouses"].includes(i.category) && lightness(i.primaryColor) > 0.86 },
  { key: "neutral-blazer", label: "Neutral tailored blazer", why: "Instantly elevates denim, dresses and knits.", test: (i) => i.category === "blazers" && isNeutral(i.primaryColor) },
  { key: "dark-jeans", label: "Dark straight-leg jeans", why: "Dresses up or down, every season.", test: (i) => i.category === "jeans" && lightness(i.primaryColor) < 0.45 },
  { key: "tailored-trousers", label: "Tailored trousers", why: "The backbone of polished work dressing.", test: (i) => i.category === "trousers" },
  { key: "dark-dress", label: "Black or navy dress", why: "Your answer to every last-minute invitation.", test: (i) => i.category === "dresses" && lightness(i.primaryColor) < 0.25 },
  { key: "knit", label: "Fine-gauge knit", why: "Cashmere or merino layering for three seasons.", test: (i) => i.category === "sweaters" || i.category === "cardigans" },
  { key: "coat", label: "Timeless coat or trench", why: "The first thing people see from October to March.", test: (i) => i.category === "coats" },
  { key: "white-sneakers", label: "Clean white sneakers", why: "Modern ease with tailoring and dresses alike.", test: (i) => i.category === "sneakers" && lightness(i.primaryColor) > 0.8 },
  { key: "neutral-heels", label: "Neutral heels or flats", why: "Works with every palette.", test: (i) => ["heels", "flats"].includes(i.category) && isNeutral(i.primaryColor) },
  { key: "everyday-bag", label: "Structured everyday bag", why: "Finishes the look and carries the day.", test: (i) => i.category === "bags" },
];

const MEN_ESSENTIALS: EssentialDef[] = [
  { key: "white-shirt", label: "White Oxford shirt", why: "Works with suits, chinos and denim alike.", test: (i) => i.category === "shirts" && lightness(i.primaryColor) > 0.86 },
  { key: "navy-blazer", label: "Navy or charcoal blazer", why: "Instantly sharpens jeans and trousers.", test: (i) => i.category === "blazers" && isNeutral(i.primaryColor) },
  { key: "dark-jeans", label: "Dark straight-leg jeans", why: "The most versatile trousers you'll own.", test: (i) => i.category === "jeans" && lightness(i.primaryColor) < 0.45 },
  { key: "chinos", label: "Chinos or tailored trousers", why: "Smart-casual backbone for work and weekends.", test: (i) => i.category === "trousers" },
  { key: "tee", label: "Quality plain tees", why: "White, black or grey — the base of every casual look.", test: (i) => i.category === "t-shirts" },
  { key: "knit", label: "Crewneck knit", why: "Layers over shirts and tees for three seasons.", test: (i) => i.category === "sweaters" || i.category === "cardigans" },
  { key: "coat", label: "Overcoat or trench", why: "Polishes everything underneath in cold weather.", test: (i) => i.category === "coats" },
  { key: "sneakers", label: "Clean white sneakers", why: "Modern ease with almost everything.", test: (i) => i.category === "sneakers" && lightness(i.primaryColor) > 0.8 },
  { key: "leather-shoes", label: "Leather loafers or boots", why: "The step up for dinners and the office.", test: (i) => ["flats", "boots"].includes(i.category) },
  { key: "watch", label: "Classic watch", why: "A quiet signal of polish.", test: (i) => i.category === "watches" },
  { key: "belt", label: "Leather belt", why: "Match it to your shoes for an instantly put-together look.", test: (i) => i.category === "belts" },
];

const ESSENTIALS_BY: Record<Audience, EssentialDef[]> = { hijab: HIJAB_ESSENTIALS, modest: MODEST_ESSENTIALS, women: WOMEN_ESSENTIALS, men: MEN_ESSENTIALS };

export function missingEssentials(items: ClothingItem[], audience: Audience = "hijab"): Essential[] {
  return ESSENTIALS_BY[audience].map((e) => {
    const match = items.find(e.test);
    return { key: e.key, label: e.label, why: e.why, owned: !!match, match };
  });
}

function median(nums: number[]) {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function overusedItems(items: ClothingItem[]) {
  const wearable = items.filter((i) => i.wearCount > 0);
  const med = median(wearable.map((i) => i.wearCount));
  const threshold = Math.max(8, med * 2.2);
  return items.filter((i) => i.wearCount >= threshold).sort((a, b) => b.wearCount - a.wearCount);
}

export function unusedItems(items: ClothingItem[], now = Date.now(), modest = true) {
  const DAY = 86_400_000;
  return items
    .filter((i) => {
      // Never nudge her to "rediscover" a piece that isn't hijab-friendly.
      if (modest && !isHijabFriendly(i)) return false;
      const age = (now - new Date(i.createdAt).getTime()) / DAY;
      if (i.wearCount === 0) return age > 14;
      if (!i.lastWornAt) return false;
      return (now - new Date(i.lastWornAt).getTime()) / DAY > 90;
    })
    .sort((a, b) => a.wearCount - b.wearCount);
}

export interface ColorGap {
  family: ColorFamily;
  label: string;
  suggestion: string;
  share: number;
}

const FAMILY_LABEL: Record<ColorFamily, string> = {
  neutral: "Neutrals",
  denim: "Denim",
  blue: "Blues",
  green: "Greens",
  red: "Reds",
  pink: "Pinks",
  purple: "Purples",
  yellow: "Yellows",
  orange: "Warm oranges",
  brown: "Earth tones",
  metallic: "Metallics",
};

export function colorDistribution(items: ClothingItem[]) {
  const counts = new Map<ColorFamily, number>();
  for (const i of items) {
    const f = colorFamily(i.primaryColor);
    counts.set(f, (counts.get(f) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([family, count]) => ({ family, label: FAMILY_LABEL[family], count, share: count / (items.length || 1) }))
    .sort((a, b) => b.count - a.count);
}

export function colorGaps(items: ClothingItem[]): ColorGap[] {
  const dist = new Map(colorDistribution(items).map((d) => [d.family, d.share]));
  const gaps: ColorGap[] = [];
  const neutralShare = (dist.get("neutral") ?? 0) + (dist.get("brown") ?? 0) * 0.5 + (dist.get("denim") ?? 0) * 0.5;
  if (neutralShare < 0.4)
    gaps.push({ family: "neutral", label: "Foundation neutrals", suggestion: "Add ivory, camel, black or navy staples — they make every accent work harder.", share: neutralShare });
  const lights = items.filter((i) => lightness(i.primaryColor) > 0.85).length / (items.length || 1);
  if (lights < 0.12)
    gaps.push({ family: "neutral", label: "Light tones", suggestion: "A cream knit or white shirt brightens darker pieces near the face.", share: lights });
  const chromatic = ["blue", "green", "red", "pink", "purple", "yellow", "orange"] as ColorFamily[];
  const accentShare = chromatic.reduce((s, f) => s + (dist.get(f) ?? 0), 0);
  if (accentShare < 0.12)
    gaps.push({ family: "green", label: "Signature accent", suggestion: "Introduce one signature color — emerald, cobalt or butter yellow — through a knit or bag.", share: accentShare });
  if (!dist.get("metallic") && !items.some((i) => getCategory(i.category).slot === "jewelry"))
    gaps.push({ family: "metallic", label: "Metallic finish", suggestion: "Gold or silver accessories add light and polish to neutral looks.", share: 0 });
  if ((dist.get("neutral") ?? 0) > 0.75)
    gaps.push({ family: "blue", label: "Color fatigue", suggestion: "Your palette is very tonal — a single colored piece would create a focal point.", share: dist.get("neutral") ?? 0 });
  return gaps;
}

export interface SeasonalCoverage {
  season: Exclude<Season, "all">;
  count: number;
  share: number;
  hasOuter: boolean;
  hasShoes: boolean;
  gap?: string;
}

export function seasonalGaps(items: ClothingItem[]): SeasonalCoverage[] {
  const seasons: Exclude<Season, "all">[] = ["spring", "summer", "autumn", "winter"];
  const fits = (i: ClothingItem, s: Season) => !i.seasons.length || i.seasons.includes("all") || i.seasons.includes(s);
  return seasons.map((season) => {
    const pool = items.filter((i) => fits(i, season));
    const hasOuter = pool.some((i) => {
      const c = getCategory(i.category);
      return c.slot === "outer" && (season !== "winter" || c.warmth >= 4);
    });
    const hasShoes = pool.some((i) => {
      const c = getCategory(i.category);
      return c.slot === "shoes" && (season !== "winter" || ["boots", "sneakers"].includes(i.category));
    });
    let gap: string | undefined;
    const share = pool.length / (items.length || 1);
    if (season === "winter" && !hasOuter) gap = "No warm coat — essential for cold days.";
    else if (season === "winter" && !hasShoes) gap = "Add weatherproof boots for winter.";
    else if (season === "summer" && !pool.some((i) => ["sandals", "flats", "sneakers"].includes(i.category))) gap = "Add breathable summer shoes.";
    else if (share < 0.3) gap = `Only ${pool.length} pieces suit ${season} — consider a few transitional staples.`;
    else if ((season === "spring" || season === "autumn") && !hasOuter) gap = "A light jacket or trench would bridge this season.";
    return { season, count: pool.length, share, hasOuter, hasShoes, gap };
  });
}

export function closetSummary(items: ClothingItem[], audience: Audience = "hijab") {
  const essentials = missingEssentials(items, audience);
  return {
    essentials,
    missing: essentials.filter((e) => !e.owned),
    overused: overusedItems(items),
    unused: unusedItems(items, Date.now(), audience === "hijab" || audience === "modest"),
    colorGaps: colorGaps(items),
    seasonal: seasonalGaps(items),
    paletteNames: Array.from(new Set(items.map((i) => colorName(i.primaryColor)))).slice(0, 8),
  };
}
