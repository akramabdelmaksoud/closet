import type { Occasion, Pattern, Season, StyleType } from "@/lib/types";

export const STYLE_TYPES: { key: StyleType; label: string; description: string; formality: number }[] = [
  { key: "quiet-luxury", label: "Quiet Luxury", description: "Impeccable fabrics, no logos, tonal restraint.", formality: 4 },
  { key: "old-money", label: "Old Money", description: "Heritage tailoring, cable knits, navy & cream.", formality: 4 },
  { key: "elegant", label: "Elegant", description: "Graceful lines and refined finishing.", formality: 4 },
  { key: "chic", label: "Chic", description: "Effortless Parisian polish.", formality: 3 },
  { key: "casual", label: "Casual", description: "Easy, relaxed, comfortable.", formality: 2 },
  { key: "smart-casual", label: "Smart Casual", description: "Relaxed pieces elevated with tailoring.", formality: 3 },
  { key: "business", label: "Business", description: "Sharp, structured, boardroom-ready.", formality: 5 },
  { key: "streetwear", label: "Streetwear", description: "Sneakers, oversized fits, attitude.", formality: 1 },
  { key: "minimalist", label: "Minimalist", description: "Clean lines, essential palette.", formality: 3 },
  { key: "modern", label: "Modern Fashion", description: "Directional silhouettes, current shapes.", formality: 3 },
  { key: "modest", label: "Modest Fashion", description: "Graceful coverage, long lines, layering.", formality: 3 },
  { key: "contemporary-luxury", label: "Contemporary Luxury", description: "Designer statements, modern opulence.", formality: 4 },
];

export const STYLE_LABEL = Object.fromEntries(STYLE_TYPES.map((s) => [s.key, s.label])) as Record<StyleType, string>;

/** How well two styles sit together (0–1). Symmetric; missing pairs default to 0.35. */
const AFFINITY: [StyleType, StyleType, number][] = [
  ["quiet-luxury", "old-money", 0.95],
  ["quiet-luxury", "minimalist", 0.9],
  ["quiet-luxury", "elegant", 0.85],
  ["quiet-luxury", "contemporary-luxury", 0.75],
  ["old-money", "elegant", 0.85],
  ["old-money", "business", 0.75],
  ["elegant", "chic", 0.85],
  ["elegant", "modest", 0.75],
  ["elegant", "contemporary-luxury", 0.85],
  ["chic", "smart-casual", 0.8],
  ["chic", "modern", 0.8],
  ["chic", "minimalist", 0.75],
  ["casual", "smart-casual", 0.8],
  ["casual", "streetwear", 0.7],
  ["smart-casual", "business", 0.65],
  ["smart-casual", "minimalist", 0.7],
  ["business", "minimalist", 0.7],
  ["streetwear", "modern", 0.75],
  ["modern", "contemporary-luxury", 0.8],
  ["modern", "minimalist", 0.7],
  ["modest", "minimalist", 0.7],
  ["modest", "smart-casual", 0.65],
];

export function styleAffinity(a: StyleType, b: StyleType): number {
  if (a === b) return 1;
  for (const [x, y, v] of AFFINITY) if ((x === a && y === b) || (x === b && y === a)) return v;
  return 0.35;
}

export const OCCASIONS: { key: Occasion; label: string; title: string; formality: number; emoji: string }[] = [
  { key: "everyday", label: "Outfit of the Day", title: "Today's Look", formality: 2.8, emoji: "✦" },
  { key: "weekend", label: "Weekend", title: "Weekend Look", formality: 2, emoji: "☼" },
  { key: "work", label: "Work", title: "Work Look", formality: 4.2, emoji: "◆" },
  { key: "school", label: "School", title: "Campus Look", formality: 2.4, emoji: "✎" },
  { key: "travel", label: "Travel", title: "Travel Look", formality: 2.3, emoji: "✈" },
  { key: "dinner", label: "Dinner", title: "Dinner Look", formality: 4.3, emoji: "☾" },
];

export const OCCASION_LABEL = Object.fromEntries(OCCASIONS.map((o) => [o.key, o.label])) as Record<Occasion, string>;

export const SEASONS: { key: Season; label: string }[] = [
  { key: "spring", label: "Spring" },
  { key: "summer", label: "Summer" },
  { key: "autumn", label: "Autumn" },
  { key: "winter", label: "Winter" },
  { key: "all", label: "All Season" },
];

export const PATTERNS: { key: Pattern; label: string }[] = [
  { key: "solid", label: "Solid" },
  { key: "striped", label: "Striped" },
  { key: "checked", label: "Checked" },
  { key: "floral", label: "Floral" },
  { key: "printed", label: "Printed" },
  { key: "textured", label: "Textured" },
];
