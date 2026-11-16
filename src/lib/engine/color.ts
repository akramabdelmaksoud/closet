/**
 * Color science for the RR recommendation engine.
 * Works in HSL for harmony rules and in RGB distance for naming.
 */

export type ColorFamily =
  | "neutral"
  | "denim"
  | "blue"
  | "green"
  | "red"
  | "pink"
  | "purple"
  | "yellow"
  | "orange"
  | "brown"
  | "metallic";

export interface NamedColor {
  name: string;
  hex: string;
  family: ColorFamily;
}

export const NAMED_COLORS: NamedColor[] = [
  { name: "Black", hex: "#111111", family: "neutral" },
  { name: "Charcoal", hex: "#3A3D42", family: "neutral" },
  { name: "Grey", hex: "#8E9196", family: "neutral" },
  { name: "Silver", hex: "#C7CBD1", family: "metallic" },
  { name: "White", hex: "#FAFAFA", family: "neutral" },
  { name: "Ivory", hex: "#F6F1E4", family: "neutral" },
  { name: "Cream", hex: "#EFE4CC", family: "neutral" },
  { name: "Beige", hex: "#D9C6A5", family: "neutral" },
  { name: "Camel", hex: "#B98B55", family: "brown" },
  { name: "Tan", hex: "#C9A27A", family: "brown" },
  { name: "Chocolate", hex: "#5A3A26", family: "brown" },
  { name: "Brown", hex: "#7B5136", family: "brown" },
  { name: "Gold", hex: "#C9A54A", family: "metallic" },
  { name: "Navy", hex: "#1C2A4A", family: "neutral" },
  { name: "Denim", hex: "#4A6A92", family: "denim" },
  { name: "Light Denim", hex: "#8AA6C8", family: "denim" },
  { name: "Royal Blue", hex: "#246BFD", family: "blue" },
  { name: "Sky Blue", hex: "#9CC9F2", family: "blue" },
  { name: "Ice Blue", hex: "#DFF8FF", family: "blue" },
  { name: "Teal", hex: "#00897B", family: "green" },
  { name: "Emerald", hex: "#14B88F", family: "green" },
  { name: "Aqua", hex: "#8EF5D4", family: "green" },
  { name: "Sage", hex: "#A3B49A", family: "green" },
  { name: "Olive", hex: "#6B6B3A", family: "green" },
  { name: "Forest", hex: "#2E4A36", family: "green" },
  { name: "Burgundy", hex: "#6D1F2F", family: "red" },
  { name: "Red", hex: "#C8323C", family: "red" },
  { name: "Coral", hex: "#F27C6B", family: "orange" },
  { name: "Blush", hex: "#EBC3BE", family: "pink" },
  { name: "Rose", hex: "#D88A9A", family: "pink" },
  { name: "Lavender", hex: "#B9AEDC", family: "purple" },
  { name: "Plum", hex: "#5E2D57", family: "purple" },
  { name: "Butter", hex: "#F3E39A", family: "yellow" },
  { name: "Mustard", hex: "#C99A2E", family: "yellow" },
  { name: "Terracotta", hex: "#B8583A", family: "orange" },
  { name: "Rust", hex: "#9A4A24", family: "orange" },
];

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export function normalizeHex(hex: string): string {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return "#C9CED6";
  return `#${h.toUpperCase()}`;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = normalizeHex(hex).slice(1);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

export function hexToHsl(hex: string): HSL {
  const [r0, g0, b0] = hexToRgb(hex);
  const r = r0 / 255, g = g0 / 255, b = b0 / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      default: h = (r - g) / d + 4;
    }
    h *= 60;
  }
  return { h, s, l };
}

/** Perceptually weighted RGB distance ("redmean"). */
export function colorDistance(a: string, b: string): number {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const rm = (r1 + r2) / 2;
  const dr = r1 - r2, dg = g1 - g2, db = b1 - b2;
  return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
}

export function nearestNamedColor(hex: string): NamedColor {
  let best = NAMED_COLORS[0];
  let bestD = Infinity;
  for (const c of NAMED_COLORS) {
    const d = colorDistance(hex, c.hex);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

export function colorName(hex: string) {
  return nearestNamedColor(hex).name;
}

export function colorFamily(hex: string): ColorFamily {
  const { s, l } = hexToHsl(hex);
  if (s < 0.12 || l > 0.94 || l < 0.1) return "neutral";
  return nearestNamedColor(hex).family;
}

/** Neutrals (incl. denim, camel, metallics) pair with nearly anything. */
export function isNeutral(hex: string): boolean {
  const f = colorFamily(hex);
  return f === "neutral" || f === "denim" || f === "metallic" || (f === "brown" && hexToHsl(hex).s < 0.55);
}

export function hueDistance(a: number, b: number) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

export type HarmonyKind = "neutral" | "monochrome" | "analogous" | "complementary" | "split" | "triadic" | "clash";

export function pairHarmony(a: string, b: string): { score: number; kind: HarmonyKind } {
  const na = isNeutral(a), nb = isNeutral(b);
  if (na && nb) return { score: 0.92, kind: "neutral" };
  if (na || nb) return { score: 0.95, kind: "neutral" };
  const A = hexToHsl(a), B = hexToHsl(b);
  const d = hueDistance(A.h, B.h);
  // Very different saturation reads as intentional contrast; similar saturation reads cohesive.
  const satPenalty = Math.abs(A.s - B.s) > 0.55 ? 0.06 : 0;
  if (d <= 12) return { score: 0.96 - satPenalty, kind: "monochrome" };
  if (d <= 40) return { score: 0.93 - satPenalty, kind: "analogous" };
  if (d >= 160) return { score: 0.86 - satPenalty, kind: "complementary" };
  if (d >= 135) return { score: 0.8 - satPenalty, kind: "split" };
  if (d >= 105 && d <= 135) return { score: 0.72 - satPenalty, kind: "triadic" };
  return { score: 0.5 - satPenalty, kind: "clash" };
}

export interface PaletteHarmony {
  score: number;
  dominantKind: HarmonyKind;
  chromaticCount: number;
}

/** Scores the harmony of a whole outfit palette (0–1). */
export function paletteHarmony(colors: string[]): PaletteHarmony {
  const unique = Array.from(new Set(colors.map(normalizeHex)));
  if (unique.length <= 1) return { score: 0.9, dominantKind: "monochrome", chromaticCount: unique.filter((c) => !isNeutral(c)).length };
  const kinds: Record<string, number> = {};
  let total = 0, n = 0;
  for (let i = 0; i < unique.length; i++) {
    for (let j = i + 1; j < unique.length; j++) {
      const { score, kind } = pairHarmony(unique[i], unique[j]);
      total += score;
      n++;
      kinds[kind] = (kinds[kind] ?? 0) + 1;
    }
  }
  const chromatic = unique.filter((c) => !isNeutral(c));
  // Distinct chromatic hue families beyond 2 start to feel busy.
  const hueFamilies = new Set(chromatic.map((c) => Math.round(hexToHsl(c).h / 30)));
  const busyPenalty = Math.max(0, hueFamilies.size - 2) * 0.08;
  // A palette of only neutrals is safe but benefits from one accent.
  const accentBonus = chromatic.length === 1 ? 0.04 : 0;
  const dominantKind = (Object.entries(kinds).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "neutral") as HarmonyKind;
  return {
    score: Math.max(0, Math.min(1, total / n - busyPenalty + accentBonus)),
    dominantKind,
    chromaticCount: chromatic.length,
  };
}

export const HARMONY_COPY: Record<HarmonyKind, string> = {
  neutral: "Grounded in refined neutrals",
  monochrome: "Tonal monochrome dressing",
  analogous: "Analogous color harmony",
  complementary: "Confident complementary contrast",
  split: "Split-complementary balance",
  triadic: "Playful triadic accents",
  clash: "Bold color contrast",
};

/** Similarity between an outfit palette and a target palette (0–1). */
export function paletteSimilarity(colors: string[], target: string[]): number {
  if (!colors.length || !target.length) return 0;
  const maxD = 765;
  let sum = 0;
  for (const t of target) {
    const best = Math.min(...colors.map((c) => colorDistance(c, t)));
    sum += 1 - Math.min(best, maxD) / maxD;
  }
  return sum / target.length;
}

/** Readable text color on top of a background swatch. */
export function onColor(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? "#0E2A2F" : "#FFFFFF";
}

export function shade(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const f = (v: number) => (amount < 0 ? v * (1 + amount) : v + (255 - v) * amount);
  return rgbToHex(f(r), f(g), f(b));
}
