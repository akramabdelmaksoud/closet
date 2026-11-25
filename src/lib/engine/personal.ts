/**
 * Personal fit — how well a look flatters *this* person (undertone, height, body shape, fit, age).
 * Gentle, positive rules: it nudges rankings and explains choices; it never "rules out" a body.
 */
import { getCategory } from "@/lib/constants/categories";
import { heightBand, type ProfileTraits } from "@/lib/profile/traits";
import type { ClothingItem, StyleType } from "@/lib/types";
import { hexToHsl, isNeutral, paletteSimilarity } from "./color";

const slotOf = (i: ClothingItem) => getCategory(i.category).slot;
const text = (i: ClothingItem) => [i.name, ...i.tags].join(" ").toLowerCase();

/** Warm (+1) … cool (−1) temperature of a color; neutrals ≈ 0. */
export function colorTemperature(hex: string): number {
  const { h, s, l } = hexToHsl(hex);
  if (s < 0.12 || l < 0.08 || l > 0.96) return 0;
  // Reds/oranges/yellows/warm browns are warm; blues/purples/blue-greens are cool.
  if (h < 70 || h >= 330) return 1;
  if (h >= 160 && h < 300) return -1;
  return h < 100 ? 0.4 : h < 160 ? -0.2 : -0.6;
}

/** How well a color near the face suits an undertone (0.7–1). */
export function undertoneMatch(hex: string, undertone: ProfileTraits["undertone"]): number {
  if (undertone === "neutral" || undertone === "unsure" || isNeutral(hex)) return 1;
  const t = colorTemperature(hex);
  const want = undertone === "warm" ? 1 : -1;
  return t === 0 ? 1 : t * want > 0 ? 1 : 0.72;
}

const YOUTHFUL: StyleType[] = ["streetwear", "modern", "casual", "chic"];
const TIMELESS: StyleType[] = ["elegant", "quiet-luxury", "old-money", "minimalist", "contemporary-luxury"];

export interface PersonalFit {
  score: number;
  reasons: string[];
}

export function personalFit(items: ClothingItem[], t?: ProfileTraits | null): PersonalFit {
  if (!t || !items.length) return { score: 0.85, reasons: [] };
  const reasons: string[] = [];
  const scores: number[] = [];
  const face = items.filter((i) => ["top", "outer", "dress", "hijab", "scarf"].includes(slotOf(i)));
  const tops = items.filter((i) => ["top", "outer"].includes(slotOf(i)));
  const bottoms = items.filter((i) => slotOf(i) === "bottom");
  const lightness = (list: ClothingItem[]) => (list.length ? list.reduce((s, i) => s + hexToHsl(i.primaryColor).l, 0) / list.length : 0.5);

  // 1. Undertone — the colors closest to the face matter most.
  if (face.length && t.undertone !== "unsure" && t.undertone !== "neutral") {
    const m = face.reduce((s, i) => s + undertoneMatch(i.primaryColor, t.undertone), 0) / face.length;
    scores.push(m);
    if (m >= 0.97 && face.some((i) => !isNeutral(i.primaryColor))) reasons.push(`Colors near your face flatter your ${t.undertone} undertone`);
  }

  // 2. Skin depth — rich/deep tones glow in saturated jewel tones; fair skin in softer or crisp contrasts.
  if (t.skinTone && face.length) {
    const sat = face.reduce((s, i) => s + hexToHsl(i.primaryColor).s, 0) / face.length;
    if (t.skinTone === "deep" || t.skinTone === "rich") {
      scores.push(sat > 0.35 || face.some((i) => hexToHsl(i.primaryColor).l > 0.85) ? 1 : 0.86);
      if (sat > 0.45) reasons.push("Rich, saturated tones that glow against your skin");
    }
  }

  // 3. Height — petite frames love tonal columns; tall frames carry long layers beautifully.
  const band = heightBand(t);
  const core = items.filter((i) => ["top", "outer", "bottom", "dress"].includes(slotOf(i)));
  if (band && core.length >= 2) {
    const tonal = paletteSimilarity(core.map((i) => i.primaryColor), [core[0].primaryColor]) > 0.8;
    if (band === "petite") {
      const longOuter = items.some((i) => ["coats", "abayas"].includes(i.category) || /\b(longline|maxi|duster)\b/.test(text(i)));
      scores.push(tonal ? 1 : longOuter ? 0.88 : 0.93);
      if (tonal) reasons.push("A tonal column that lengthens your frame");
    } else if (band === "tall") {
      const long = items.some((i) => /\b(longline|maxi|duster|wide[- ]leg)\b/.test(text(i)) || ["coats", "abayas"].includes(i.category));
      scores.push(long ? 1 : 0.95);
      if (long) reasons.push("Long lines that your height carries effortlessly");
    }
  }

  // 4. Body shape — balance proportions through color, structure and definition.
  const has = (re: RegExp) => items.some((i) => re.test(text(i)));
  const cats = new Set(items.map((i) => i.category));
  const topL = lightness(tops), botL = lightness(bottoms);
  switch (t.bodyShape) {
    case "pear":
    case "triangle":
      if (tops.length && bottoms.length) {
        const up = topL > botL + 0.05 || cats.has("blazers") || cats.has("jackets");
        scores.push(up ? 1 : 0.88);
        if (up) reasons.push("Draws the eye up — beautifully balanced for your shape");
      }
      break;
    case "inverted-triangle":
      if (bottoms.length) {
        const balance = botL > topL + 0.05 || has(/\b(wide[- ]leg|a[- ]line|pleated|flared|maxi)\b/) || bottoms.some((b) => b.pattern !== "solid");
        scores.push(balance ? 1 : 0.9);
        if (balance) reasons.push("Volume below balances your shoulders");
      }
      break;
    case "apple":
    case "oval": {
      const flow = cats.has("dresses") || cats.has("abayas") || cats.has("blazers") || has(/\b(longline|open|wrap|empire|flowy|relaxed)\b/);
      scores.push(flow ? 1 : 0.9);
      if (flow) reasons.push("A long, open line that flatters your silhouette");
      break;
    }
    case "hourglass":
      if (cats.has("belts") || has(/\b(wrap|belted|tailored)\b/)) {
        scores.push(1);
        reasons.push("Defines the waist — made for your curves");
      } else scores.push(0.93);
      break;
    case "rectangle":
    case "trapezoid":
      if (items.some((i) => slotOf(i) === "outer") || cats.has("belts")) {
        scores.push(1);
        reasons.push("Layers that add shape and dimension");
      } else scores.push(0.93);
      break;
  }

  // 5. Fit preference.
  if (t.fit === "relaxed") scores.push(has(/\b(oversized|relaxed|loose|wide[- ]leg|maxi|flowy)\b/) || cats.has("abayas") || cats.has("hoodies") ? 1 : 0.93);
  if (t.fit === "fitted") scores.push(has(/\b(tailored|slim|structured|fitted)\b/) || cats.has("blazers") ? 1 : 0.94);

  // 6. Age — a light nudge toward styles people of that age typically love.
  const styles = items.flatMap((i) => i.styles);
  if (styles.length) {
    const young = t.ageRange === "under-18" || t.ageRange === "18-24";
    const mature = t.ageRange === "45-54" || t.ageRange === "55+";
    if (young) scores.push(styles.some((s) => YOUTHFUL.includes(s)) ? 1 : 0.95);
    if (mature) scores.push(styles.some((s) => TIMELESS.includes(s)) ? 1 : 0.94);
  }

  const score = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0.85;
  return { score, reasons: reasons.slice(0, 2) };
}
