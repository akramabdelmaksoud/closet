/**
 * Closet Intelligence — detects missing essentials, over/under-used pieces,
 * color gaps and seasonal gaps.
 */
import { getCategory } from "@/lib/constants/categories";
import type { ClothingItem, Season } from "@/lib/types";
import { colorFamily, colorName, hexToHsl, isNeutral, type ColorFamily } from "./color";

export interface Essential {
  key: string;
  label: string;
  why: string;
  owned: boolean;
  match?: ClothingItem;
}

const lightness = (hex: string) => hexToHsl(hex).l;

const ESSENTIALS: { key: string; label: string; why: string; test: (i: ClothingItem) => boolean }[] = [
  { key: "white-shirt", label: "Crisp white shirt", why: "The most versatile top in any wardrobe — tucks into everything.", test: (i) => ["shirts", "blouses"].includes(i.category) && lightness(i.primaryColor) > 0.86 },
  { key: "neutral-blazer", label: "Neutral tailored blazer", why: "Instantly elevates denim, dresses and knits.", test: (i) => i.category === "blazers" && isNeutral(i.primaryColor) },
  { key: "dark-jeans", label: "Dark straight-leg jeans", why: "Dresses up or down, every season.", test: (i) => i.category === "jeans" && lightness(i.primaryColor) < 0.45 },
  { key: "tailored-trousers", label: "Tailored trousers", why: "The backbone of polished work dressing.", test: (i) => i.category === "trousers" },
  { key: "lbd", label: "Little black (or navy) dress", why: "Your answer to every last-minute invitation.", test: (i) => i.category === "dresses" && lightness(i.primaryColor) < 0.25 },
  { key: "knit", label: "Fine-gauge knit", why: "Cashmere or merino layering for three seasons.", test: (i) => i.category === "sweaters" || i.category === "cardigans" },
  { key: "coat", label: "Timeless coat or trench", why: "The first thing people see from October to March.", test: (i) => i.category === "coats" },
  { key: "white-sneakers", label: "Clean white sneakers", why: "Modern ease with tailoring and dresses alike.", test: (i) => i.category === "sneakers" && lightness(i.primaryColor) > 0.8 },
  { key: "neutral-heels", label: "Neutral heels or flats", why: "Lengthens the leg and works with every palette.", test: (i) => ["heels", "flats"].includes(i.category) && isNeutral(i.primaryColor) },
  { key: "everyday-bag", label: "Structured everyday bag", why: "Finishes the look and carries the day.", test: (i) => i.category === "bags" },
  { key: "watch", label: "Classic watch", why: "Quiet signal of polish.", test: (i) => i.category === "watches" },
  { key: "fine-jewelry", label: "Everyday fine jewelry", why: "Gold or silver essentials worn on repeat.", test: (i) => getCategory(i.category).slot === "jewelry" },
];

export function missingEssentials(items: ClothingItem[]): Essential[] {
  return ESSENTIALS.map((e) => {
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

export function unusedItems(items: ClothingItem[], now = Date.now()) {
  const DAY = 86_400_000;
  return items
    .filter((i) => {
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

export function closetSummary(items: ClothingItem[]) {
  const essentials = missingEssentials(items);
  return {
    essentials,
    missing: essentials.filter((e) => !e.owned),
    overused: overusedItems(items),
    unused: unusedItems(items),
    colorGaps: colorGaps(items),
    seasonal: seasonalGaps(items),
    paletteNames: Array.from(new Set(items.map((i) => colorName(i.primaryColor)))).slice(0, 8),
  };
}
