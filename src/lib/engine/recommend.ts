/**
 * RR Closet recommendation engine.
 *
 * Scores outfits on six weighted dimensions:
 *   color harmony · season · occasion (formality) · style · weather · balance
 * and composes complete looks (base → shoes → layer → accessories) from a wardrobe.
 * Pure TypeScript — runs identically in the browser and in API routes.
 */
import { getCategory, NON_OUTFIT_CATEGORIES, SLOT_ORDER } from "@/lib/constants/categories";
import { OCCASIONS, OCCASION_LABEL, STYLE_LABEL, STYLE_TYPES, styleAffinity } from "@/lib/constants/styles";
import type {
  ClothingItem,
  GeneratedOutfit,
  Occasion,
  RecommendationContext,
  ScoreBreakdown,
  Season,
  Slot,
  StyleType,
} from "@/lib/types";
import { HARMONY_COPY, colorName, paletteHarmony, paletteSimilarity } from "./color";
import { covers, hijabCheck, outfitHijabCheck, type CoverNeed } from "./modesty";
import { personalFit } from "./personal";
import { isInLaundry, isWishlist } from "@/lib/items/status";
import { WOMEN_ONLY_CATEGORIES } from "@/lib/profile/traits";

/** Modest (coverage-checked) styling — on for hijab and "modest" profiles. */
const isModest = (ctx: RecommendationContext) => !!ctx.modest || !!ctx.hijab;
/** Hijab styling: modest + a coordinated hijab in every look. */
const isHijab = (ctx: RecommendationContext) => ctx.hijab ?? !!ctx.modest;
/** Pieces this person would never be offered (men never get dresses, hijabs, heels…). */
const genderAllows = (ctx: RecommendationContext, i: Pick<ClothingItem, "category">) => ctx.gender !== "male" || !WOMEN_ONLY_CATEGORIES.has(i.category);

const WEIGHTS: Record<keyof ScoreBreakdown, number> = {
  color: 0.27,
  season: 0.16,
  occasion: 0.2,
  style: 0.17,
  weather: 0.12,
  balance: 0.08,
};

const CORE_SLOTS: Slot[] = ["outer", "top", "bottom", "dress", "shoes"];

/** Hard rules — pieces that never belong at an occasion. */
const OCCASION_BANS: Partial<Record<Occasion, string[]>> = {
  work: ["hoodies", "shorts", "leggings", "sportswear", "tank-tops"],
  dinner: ["hoodies", "leggings", "sportswear"],
  school: [],
  travel: [],
};

const STYLE_FORMALITY_SHIFT: Partial<Record<StyleType, number>> = {
  business: 0.6,
  "old-money": 0.4,
  "quiet-luxury": 0.4,
  elegant: 0.4,
  "contemporary-luxury": 0.3,
  streetwear: -0.7,
  casual: -0.4,
};

const ADJACENT: Record<Exclude<Season, "all">, Season[]> = {
  spring: ["summer", "autumn"],
  summer: ["spring"],
  autumn: ["winter", "spring"],
  winter: ["autumn"],
};

export function itemSlot(item: Pick<ClothingItem, "category">): Slot {
  return getCategory(item.category).slot;
}

export function itemFormality(item: ClothingItem): number {
  const base = getCategory(item.category).formality;
  if (!item.styles.length) return base;
  const shift = item.styles.reduce((s, st) => s + (STYLE_FORMALITY_SHIFT[st] ?? 0), 0) / item.styles.length;
  return Math.max(1, Math.min(5, base + shift));
}

export function seasonFromDate(date = new Date(), hemisphere: "north" | "south" = "north"): Exclude<Season, "all"> {
  const m = date.getMonth();
  const north: Exclude<Season, "all">[] = ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"];
  const s = north[m];
  if (hemisphere === "north") return s;
  return ({ winter: "summer", summer: "winter", spring: "autumn", autumn: "spring" } as const)[s];
}

export function resolveSeason(ctx: RecommendationContext): Exclude<Season, "all"> {
  if (ctx.season && ctx.season !== "all") return ctx.season;
  const t = ctx.weather?.feelsLikeC;
  const bySeason = seasonFromDate(ctx.date, ctx.hemisphere);
  if (t == null) return bySeason;
  if (t >= 24) return "summer";
  if (t <= 7) return "winter";
  if (bySeason === "summer" || bySeason === "winter") return t >= 15 ? "spring" : "autumn";
  return bySeason;
}

function seasonFit(item: ClothingItem, season: Exclude<Season, "all">) {
  if (!item.seasons.length || item.seasons.includes("all") || item.seasons.includes(season)) return 1;
  if (item.seasons.some((s) => ADJACENT[season].includes(s))) return 0.6;
  return 0.15;
}

function occasionTarget(occasion: Occasion, style?: StyleType | null) {
  const base = OCCASIONS.find((o) => o.key === occasion)?.formality ?? 3;
  const st = style ? STYLE_TYPES.find((s) => s.key === style)?.formality : undefined;
  return st ? base * 0.65 + st * 0.35 : base;
}

function occasionFit(item: ClothingItem, target: number) {
  return Math.max(0, 1 - Math.abs(itemFormality(item) - target) / 3.2);
}

function styleTargets(ctx: RecommendationContext): StyleType[] {
  if (ctx.style) return [ctx.style];
  const base = ctx.preferredStyles ?? [];
  return isModest(ctx) && !base.includes("modest") ? [...base, "modest"] : base;
}

const COVERAGE: Record<string, number> = { shorts: 0.05, swimwear: 0, "tank-tops": 0.25, leggings: 0.45, "t-shirts": 0.75, sandals: 0.85 };

/** How much an item covers (0–1) for modest, hijab-friendly styling. */
export function modestCoverage(item: Pick<ClothingItem, "category" | "tags" | "styles" | "name">): number {
  if (!hijabCheck(item).ok) return 0;
  const tags = [item.name, ...item.tags].map((t) => t.toLowerCase()).join(" ");
  if (/\b(mini|sleeveless|crop|cropped|strapless|backless|sheer|bodycon)\b/.test(tags)) return 0.2;
  if (/\b(maxi|long sleeve|long-sleeve|modest|loose)\b/.test(tags)) return 1;
  if (item.category === "abayas" || item.category === "hijabs" || item.styles.includes("modest")) return 1;
  return COVERAGE[item.category] ?? 0.9;
}

function outfitModesty(core: ClothingItem[]): number {
  if (!core.length) return 0.8;
  const hasOuter = core.some((i) => itemSlot(i) === "outer");
  const hasDress = core.some((i) => itemSlot(i) === "dress");
  const vals = core.map((i) => {
    let c = modestCoverage(i);
    // Layering rescues lighter pieces: a cardigan over a tee, leggings under a dress.
    if (hasOuter && itemSlot(i) === "top") c = Math.max(c, 0.85);
    if (hasDress && i.category === "leggings") c = 0.9;
    return c;
  });
  return Math.min(...vals) * 0.6 + (vals.reduce((a, b) => a + b, 0) / vals.length) * 0.4;
}

function styleFit(item: ClothingItem, targets: StyleType[]) {
  if (!targets.length) return 0.82;
  if (!item.styles.length) return 0.62;
  let best = 0;
  for (const s of item.styles) for (const t of targets) best = Math.max(best, styleAffinity(s, t));
  return best;
}

function idealWarmth(feelsLikeC: number) {
  return feelsLikeC >= 24 ? 2 : 3 + Math.min(9, (20 - feelsLikeC) / 2.5);
}

function weatherFit(items: ClothingItem[], ctx: RecommendationContext): number {
  const w = ctx.weather;
  if (!w) return 0.85;
  const warmth = items.reduce((s, i) => s + getCategory(i.category).warmth, 0);
  const ideal = idealWarmth(w.feelsLikeC);
  let score = w.feelsLikeC >= 24 ? 1 - Math.max(0, warmth - ideal) / 5 : 1 - Math.abs(warmth - ideal) / 6;
  const rainy = w.precipitationChance >= 55 || w.precipitationMm > 0.5;
  const cats = new Set(items.map((i) => i.category));
  if (rainy && cats.has("sandals")) score -= 0.3;
  if (rainy && (cats.has("boots") || cats.has("coats") || cats.has("jackets"))) score += 0.08;
  if (w.isDay && w.uvIndex >= 4 && cats.has("sunglasses")) score += 0.06;
  if (w.feelsLikeC < 8 && cats.has("scarves")) score += 0.06;
  return Math.max(0, Math.min(1, score));
}

function balanceFit(core: ClothingItem[]): number {
  const patterned = core.filter((i) => i.pattern !== "solid" && i.pattern !== "textured").length;
  const patternScore = patterned === 0 ? 0.88 : patterned === 1 ? 1 : patterned === 2 ? 0.58 : 0.35;
  const f = core.map(itemFormality);
  const mean = f.reduce((a, b) => a + b, 0) / (f.length || 1);
  const std = Math.sqrt(f.reduce((a, b) => a + (b - mean) ** 2, 0) / (f.length || 1));
  return patternScore * 0.6 + (1 - Math.min(std / 1.8, 1)) * 0.4;
}

function avg(nums: number[]) {
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
}

export interface OutfitScore {
  score: number;
  breakdown: ScoreBreakdown;
  reasons: string[];
  missing: string[];
}

/** Scores any set of items as an outfit (used by the builder and the generator). */
export function scoreOutfit(items: ClothingItem[], ctx: RecommendationContext): OutfitScore {
  const wearable = items.filter((i) => !NON_OUTFIT_CATEGORIES.has(i.category));
  if (!wearable.length) {
    return { score: 0, breakdown: { color: 0, season: 0, occasion: 0, style: 0, weather: 0, balance: 0 }, reasons: [], missing: ["Add pieces to begin"] };
  }
  const season = resolveSeason(ctx);
  const target = occasionTarget(ctx.occasion, ctx.style);
  const targets = styleTargets(ctx);
  const core = wearable.filter((i) => CORE_SLOTS.includes(itemSlot(i)));
  const accessories = wearable.filter((i) => !CORE_SLOTS.includes(itemSlot(i)));
  const weighted = (fn: (i: ClothingItem) => number) =>
    (core.reduce((s, i) => s + fn(i), 0) + accessories.reduce((s, i) => s + fn(i) * 0.4, 0)) /
    (core.length + accessories.length * 0.4 || 1);

  // Color: core garments drive harmony, accessories contribute their primary color.
  const palette = [...core.flatMap((i) => [i.primaryColor, ...i.colors.slice(0, 1)]), ...accessories.map((i) => i.primaryColor)];
  const harmony = paletteHarmony(palette);
  let color = harmony.score;
  if (ctx.paletteBias?.length) color = color * 0.6 + paletteSimilarity(palette, ctx.paletteBias) * 0.4;

  const modest = isModest(ctx);
  const hijabMode = isHijab(ctx);
  const modesty = modest ? outfitModesty(core) : 1;
  const verdict = modest ? outfitHijabCheck(wearable) : { ok: true, problems: [] as string[], unmet: [] };
  const personal = personalFit(wearable, ctx.traits);
  const styleScore = weighted((i) => styleFit(i, targets));
  const breakdown: ScoreBreakdown = {
    color,
    season: weighted((i) => seasonFit(i, season)),
    occasion: weighted((i) => occasionFit(i, target)),
    style: (modest ? styleScore * 0.5 + modesty * 0.5 : styleScore) * (ctx.traits ? 0.72 : 1) + (ctx.traits ? personal.score * 0.28 : 0),
    weather: weatherFit(wearable, ctx),
    balance: balanceFit(core.length ? core : wearable),
  };
  const hijab = wearable.find((i) => itemSlot(i) === "hijab");

  const slots = new Set(wearable.map(itemSlot));
  const missing: string[] = [];
  const hasBase = slots.has("dress") || (slots.has("top") && slots.has("bottom"));
  if (!hasBase) {
    if (!slots.has("dress") && !slots.has("top")) missing.push("A top or dress");
    if (slots.has("top") && !slots.has("bottom")) missing.push("A bottom");
    if (slots.has("bottom") && !slots.has("top")) missing.push("A top");
  }
  if (!slots.has("shoes")) missing.push("Shoes");
  const feels = ctx.weather?.feelsLikeC;
  if (feels != null && feels < 14 && !slots.has("outer")) missing.push("A warm layer");
  if (!slots.has("bag") && hasBase) missing.push("A bag to finish");
  if (hijabMode && !hijab && hasBase) missing.push("A hijab to coordinate");
  for (const i of wearable) if (isInLaundry(i)) missing.unshift(`${i.name} is in the wash`);
  if (ctx.gender === "male") for (const i of wearable) if (!genderAllows(ctx, i)) missing.unshift(`${i.name} isn't part of your style profile`);
  for (const p of verdict.problems) if (!missing.includes(p)) missing.unshift(p);
  if (modest && verdict.ok && modesty < 0.7) missing.push("A longer layer for coverage");

  let raw = (Object.keys(WEIGHTS) as (keyof ScoreBreakdown)[]).reduce((s, k) => s + breakdown[k] * WEIGHTS[k], 0);
  if (!hasBase) raw *= 0.75;
  if (modest && modesty < 0.6) raw *= 0.7;
  if (!verdict.ok) raw *= 0.45;
  if (!slots.has("shoes")) raw *= 0.92;
  const score = Math.round(Math.max(0, Math.min(99, raw * 100 + (hasBase && slots.has("shoes") ? 3 : 0))));

  const reasons: string[] = [];
  if (breakdown.color >= 0.86) reasons.push(`Excellent color harmony — ${HARMONY_COPY[harmony.dominantKind].toLowerCase()}`);
  else if (breakdown.color >= 0.72) reasons.push(`Good color harmony — ${HARMONY_COPY[harmony.dominantKind].toLowerCase()}`);
  if (breakdown.season >= 0.9) reasons.push(`Seasonal compatibility for ${season}`);
  if (breakdown.occasion >= 0.82) reasons.push(`Perfectly pitched for ${OCCASION_LABEL[ctx.occasion].toLowerCase()}`);
  if (breakdown.style >= 0.84) {
    reasons.push(
      ctx.style
        ? `True to ${STYLE_LABEL[ctx.style]}`
        : targets.length
          ? `Matches your preferred style (${targets.slice(0, 2).map((t) => STYLE_LABEL[t]).join(", ")})`
          : "Cohesive stylistic direction",
    );
  }
  if (ctx.weather && breakdown.weather >= 0.82) reasons.push(`Weather-ready for ${Math.round(ctx.weather.feelsLikeC)}° and ${ctx.weather.condition.toLowerCase()}`);
  if (breakdown.balance >= 0.85) reasons.push("Balanced proportions with a single focal point");
  if (modest && verdict.ok && modesty >= 0.85) reasons.push(hijabMode ? "Hijab-checked: long sleeves, full coverage" : "Modesty-checked: long sleeves, full coverage");
  for (const r of personal.reasons) reasons.push(r);
  if (hijab) {
    const others = wearable.filter((i) => i !== hijab).map((i) => i.primaryColor);
    if (paletteHarmony([...others, hijab.primaryColor]).score >= 0.82) reasons.push(`${colorName(hijab.primaryColor)} hijab tone-matched to the palette`);
  }
  if (ctx.paletteBias?.length && color >= 0.8) reasons.push("Echoes your inspiration palette");
  if (!reasons.length) reasons.push("A wearable foundation — refine with the suggestions below");

  return { score, breakdown, reasons, missing };
}

const TITLES: Record<Occasion, string[]> = {
  everyday: ["Effortless Today", "Daylight Muse", "Modern Classic", "Morning Light", "Soft Power"],
  weekend: ["Sunday Market", "Riviera Weekend", "Café Society", "Garden Brunch", "Slow Saturday"],
  work: ["Boardroom Poise", "Editor's Desk", "Gallery Morning", "Corner Office", "Quiet Authority"],
  school: ["Library Chic", "Campus Muse", "Lecture Hall Polish", "Study Session", "Quad Classic"],
  travel: ["Jet-Set Ease", "First Class", "Coastal Escape", "Terminal Chic", "Grand Tour"],
  dinner: ["Candlelit Soirée", "Velvet Hour", "Midnight Supper", "Champagne Toast", "Golden Hour"],
};

export function outfitTitle(occasion: Occasion, items: ClothingItem[], index = 0) {
  const pool = TITLES[occasion];
  const lead = items.find((i) => itemSlot(i) === "dress" || itemSlot(i) === "outer" || itemSlot(i) === "top");
  const seed = (lead?.id ?? "").split("").reduce((s, c) => s + c.charCodeAt(0), 0) + index;
  return pool[seed % pool.length];
}

interface GenerateOptions {
  count?: number;
  /** 0 – deterministic best; 1 – very exploratory. */
  variety?: number;
}

function individualFit(item: ClothingItem, ctx: RecommendationContext, season: Exclude<Season, "all">, target: number, targets: StyleType[]) {
  let s = seasonFit(item, season) * 0.34 + occasionFit(item, target) * 0.36 + styleFit(item, targets) * 0.3;
  if (ctx.paletteBias?.length) s = s * 0.75 + paletteSimilarity([item.primaryColor], ctx.paletteBias) * 0.25;
  if (item.favorite) s += 0.03;
  return s;
}

/** Composes complete looks from a wardrobe. */
export function generateOutfits(wardrobe: ClothingItem[], ctx: RecommendationContext, opts: GenerateOptions = {}): GeneratedOutfit[] {
  const count = opts.count ?? 3;
  const variety = opts.variety ?? 0;
  const season = resolveSeason(ctx);
  const target = occasionTarget(ctx.occasion, ctx.style);
  const targets = styleTargets(ctx);
  const bans = new Set(OCCASION_BANS[ctx.occasion] ?? []);
  const exclude = new Set(ctx.excludeIds ?? []);
  const anchor = ctx.anchorId ? wardrobe.find((i) => i.id === ctx.anchorId) : undefined;
  const modest = isModest(ctx);
  // A piece that fails the hijab check (or isn't for this person) can't be styled — not even as the hero piece.
  if (anchor && ((modest && !hijabCheck(anchor).ok) || !genderAllows(ctx, anchor))) return [];
  const anchorSlot = anchor ? itemSlot(anchor) : undefined;
  const jitter = () => (variety ? (Math.random() - 0.5) * variety * 0.25 : 0);

  const eligible = wardrobe.filter(
    (i) =>
      !NON_OUTFIT_CATEGORIES.has(i.category) &&
      !exclude.has(i.id) &&
      // Hijab / modesty check: mini / sleeveless / sheer / shorts are never proposed.
      (!modest || hijabCheck(i).ok) &&
      // In the wash (or only on the wishlist) — not available today.
      !isInLaundry(i) &&
      !isWishlist(i) &&
      genderAllows(ctx, i) &&
      (i.id === anchor?.id || !bans.has(i.category)),
  );
  const bySlot = new Map<Slot, ClothingItem[]>();
  for (const i of eligible) {
    const s = itemSlot(i);
    if (!bySlot.has(s)) bySlot.set(s, []);
    bySlot.get(s)!.push(i);
  }
  const ranked = (slot: Slot, k: number): ClothingItem[] => {
    if (anchor && anchorSlot === slot) return [anchor];
    return (bySlot.get(slot) ?? [])
      .map((i) => ({ i, s: individualFit(i, ctx, season, target, targets) + jitter() }))
      .sort((a, b) => b.s - a.s)
      .slice(0, k)
      .map((x) => x.i);
  };

  const tops = ranked("top", 7);
  const bottoms = ranked("bottom", 6);
  const dresses = ranked("dress", 5);
  const shoes = ranked("shoes", 5);
  const outers = ranked("outer", 4);
  const feels = ctx.weather?.feelsLikeC ?? (season === "winter" ? 4 : season === "autumn" ? 12 : season === "spring" ? 16 : 26);
  const outerRequired = anchorSlot === "outer" || feels < 15;
  const outerOptional = feels < 21 || ctx.occasion === "work" || ctx.occasion === "dinner";

  const bases: ClothingItem[][] = [];
  if (anchorSlot !== "top" && anchorSlot !== "bottom") for (const d of dresses) bases.push([d]);
  if (anchorSlot !== "dress") for (const t of tops) for (const b of bottoms) bases.push([t, b]);
  if (!bases.length) {
    // Sparse wardrobe: offer whatever base pieces exist.
    const partial = [...tops, ...bottoms, ...dresses];
    for (const p of partial) bases.push([p]);
  }

  const shoeOpts: (ClothingItem | null)[] = shoes.length ? shoes : [null];
  const outerOpts: (ClothingItem | null)[] = outerRequired && outers.length ? outers : outerOptional ? [null, ...outers] : [null];

  type Candidate = { core: ClothingItem[]; result: OutfitScore; value: number };
  const candidates: Candidate[] = [];
  const allOuters = bySlot.get("outer") ?? [];
  for (const base of bases) {
    // Short sleeves or fitted bottoms are only proposed with a layer that covers them.
    const needs = new Set<CoverNeed>(modest ? base.flatMap((i) => hijabCheck(i).needs).filter((n) => !base.some((b) => covers(b, n))) : []);
    const baseOuters: (ClothingItem | null)[] = needs.size
      ? (anchorSlot === "outer" ? [anchor!] : allOuters).filter((o) => [...needs].every((n) => covers(o, n)))
      : outerOpts;
    if (!baseOuters.length) continue;
    for (const sh of shoeOpts) {
      for (const o of baseOuters) {
        const core = [o, ...base, sh].filter(Boolean) as ClothingItem[];
        const result = scoreOutfit(core, ctx);
        if (modest && !outfitHijabCheck(core).ok) continue;
        candidates.push({ core, result, value: result.score + jitter() * 40 });
      }
    }
  }
  candidates.sort((a, b) => b.value - a.value);

  // Diversity-aware selection.
  const chosen: Candidate[] = [];
  const usage = new Map<string, number>();
  const pool = candidates.slice(0, 400);
  while (chosen.length < count && pool.length) {
    let bestIdx = 0, bestVal = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const c = pool[i];
      const overlap = c.core.reduce((s, it) => s + (it.id === anchor?.id ? 0 : usage.get(it.id) ?? 0), 0);
      const v = c.value - overlap * 7;
      if (v > bestVal) { bestVal = v; bestIdx = i; }
    }
    const pick = pool.splice(bestIdx, 1)[0];
    const key = pick.core.map((i) => i.id).sort().join("|");
    if (chosen.some((c) => c.core.map((i) => i.id).sort().join("|") === key)) continue;
    chosen.push(pick);
    for (const it of pick.core) usage.set(it.id, (usage.get(it.id) ?? 0) + 1);
  }

  return chosen.flatMap((c, idx) => {
    const full = accessorize(c.core, eligible, ctx, anchor, season, target, targets);
    if (modest && !outfitHijabCheck(full).ok) return [];
    const result = scoreOutfit(full, ctx);
    return [{
      id: `gen-${idx}-${full.map((i) => i.id.slice(0, 4)).join("")}`,
      title: outfitTitle(ctx.occasion, full, idx),
      itemIds: sortBySlot(full).map((i) => i.id),
      score: result.score,
      breakdown: result.breakdown,
      reasons: result.reasons,
      missing: result.missing,
      occasion: ctx.occasion,
      style: ctx.style ?? null,
    }];
  });
}

function accessorize(
  core: ClothingItem[],
  eligible: ClothingItem[],
  ctx: RecommendationContext,
  anchor: ClothingItem | undefined,
  season: Exclude<Season, "all">,
  target: number,
  targets: StyleType[],
): ClothingItem[] {
  const out = [...core];
  const taken = new Set(out.map((i) => i.id));
  const corePalette = core.map((i) => i.primaryColor);
  const pickBest = (slot: Slot, n = 1) => {
    if (anchor && itemSlot(anchor) === slot && !taken.has(anchor.id)) {
      out.push(anchor);
      taken.add(anchor.id);
      n -= 1;
    }
    const opts = eligible
      .filter((i) => itemSlot(i) === slot && !taken.has(i.id))
      .map((i) => ({
        i,
        s:
          paletteHarmony([...corePalette, i.primaryColor]).score * 0.45 +
          individualFit(i, ctx, season, target, targets) * 0.55,
      }))
      .sort((a, b) => b.s - a.s);
    for (const { i } of opts.slice(0, Math.max(0, n))) {
      out.push(i);
      taken.add(i.id);
    }
  };
  const w = ctx.weather;
  const hasSeparates = core.some((i) => itemSlot(i) === "bottom");
  if (isHijab(ctx)) pickBest("hijab");
  pickBest("bag");
  pickBest("jewelry", ctx.occasion === "dinner" ? 2 : 1);
  if (ctx.occasion === "work" || ctx.occasion === "everyday" || ctx.occasion === "travel") pickBest("watch");
  if (hasSeparates && target >= 3) pickBest("belt");
  if (!isHijab(ctx) && ((w?.feelsLikeC ?? 20) < 10 || season === "winter")) pickBest("scarf");
  if (w ? w.isDay && (w.uvIndex >= 4 || w.code <= 1) && w.feelsLikeC > 12 : season === "summer") pickBest("eyewear");
  if (ctx.occasion === "dinner" || ctx.occasion === "work") pickBest("fragrance");
  if (anchor && !taken.has(anchor.id)) out.push(anchor);
  return out;
}

export function sortBySlot<T extends Pick<ClothingItem, "category">>(items: T[]): T[] {
  return [...items].sort((a, b) => SLOT_ORDER.indexOf(itemSlot(a)) - SLOT_ORDER.indexOf(itemSlot(b)));
}

/** Smart Match: build the best full looks around a single chosen piece. */
export function smartMatch(wardrobe: ClothingItem[], anchorId: string, ctx: Omit<RecommendationContext, "anchorId">, count = 3) {
  return generateOutfits(wardrobe, { ...ctx, anchorId }, { count });
}

/** Human description of an outfit's palette, e.g. "Ivory, Camel & Gold". */
export function paletteStory(items: ClothingItem[]) {
  const names = Array.from(new Set(items.map((i) => colorName(i.primaryColor)))).slice(0, 3);
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}
