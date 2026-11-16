/**
 * Lightweight natural-language intent parser for the RR AI Stylist.
 * Extracts occasion, style and an anchor garment from a user message so the
 * recommendation engine can build a real outfit from the user's closet.
 */
import { CATEGORIES } from "@/lib/constants/categories";
import { STYLE_TYPES } from "@/lib/constants/styles";
import { colorName } from "@/lib/engine/color";
import type { ClothingItem, Occasion, StyleType } from "@/lib/types";

export type StylistIntent =
  | "outfit"
  | "smart-match"
  | "intelligence"
  | "weather"
  | "packing"
  | "greeting"
  | "advice";

export interface ParsedIntent {
  intent: StylistIntent;
  occasion?: Occasion;
  style?: StyleType;
  anchor?: ClothingItem;
}

const OCCASION_WORDS: [Occasion, RegExp][] = [
  ["work", /\b(work|office|meeting|interview|presentation|boardroom|client|business)\b/i],
  ["dinner", /\b(dinner|date|evening|night out|party|cocktail|gala|restaurant|wedding)\b/i],
  ["weekend", /\b(weekend|brunch|saturday|sunday|market|errands|picnic)\b/i],
  ["school", /\b(school|class|campus|college|university|lecture|study)\b/i],
  ["travel", /\b(travel|trip|flight|airport|vacation|holiday|pack|packing)\b/i],
  ["everyday", /\b(today|ootd|outfit of the day|daily|everyday)\b/i],
];

const STYLE_WORDS: [StyleType, RegExp][] = [
  ["quiet-luxury", /quiet luxury|stealth wealth/i],
  ["old-money", /old money|preppy|heritage/i],
  ["contemporary-luxury", /contemporary luxury|designer/i],
  ["smart-casual", /smart casual/i],
  ["streetwear", /street ?wear|urban/i],
  ["minimalist", /minimal/i],
  ["modest", /modest|covered/i],
  ["business", /\bbusiness\b|corporate|formal/i],
  ["modern", /modern|trendy|edgy/i],
  ["elegant", /elegant|classy|sophisticated/i],
  ["chic", /\bchic\b|parisian|french/i],
  ["casual", /casual|relaxed|comfy|comfortable/i],
];

export function parseIntent(text: string, items: ClothingItem[]): ParsedIntent {
  const t = text.toLowerCase();
  const occasion = OCCASION_WORDS.find(([, re]) => re.test(t))?.[0];
  const style = STYLE_WORDS.find(([, re]) => re.test(t))?.[0] ?? STYLE_TYPES.find((s) => t.includes(s.label.toLowerCase()))?.key;

  // Anchor: best item whose name/color/category is mentioned.
  let anchor: ClothingItem | undefined;
  let best = 0;
  for (const item of items) {
    let s = 0;
    const words = item.name.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
    for (const w of words) if (t.includes(w)) s += 1;
    const cat = CATEGORIES.find((c) => c.slug === item.category);
    const catWord = cat?.label.toLowerCase().replace(/s$/, "");
    if (catWord && t.includes(catWord)) s += 1.5;
    if (t.includes(colorName(item.primaryColor).toLowerCase())) s += 1;
    if (item.brand && t.includes(item.brand.toLowerCase())) s += 1;
    if (s > best) { best = s; anchor = item; }
  }
  const wantsMatch = /\b(with|match|pair|goes with|style my|wear my|around my)\b/i.test(t);
  if (best < (wantsMatch ? 1.5 : 2.5)) anchor = undefined;

  let intent: StylistIntent = "advice";
  if (/^(hi|hello|hey|bonjour|good (morning|evening|afternoon))\b/i.test(t.trim()) && t.length < 40) intent = "greeting";
  else if (/\b(missing|gap|gaps|need to buy|should i buy|essentials|unused|overused|audit|declutter)\b/i.test(t)) intent = "intelligence";
  else if (/\b(pack|packing|suitcase|capsule)\b/i.test(t)) intent = "packing";
  else if (/\b(weather|rain|cold|hot|warm|snow|temperature)\b/i.test(t) && !occasion) intent = "weather";
  else if (anchor) intent = "smart-match";
  else if (occasion || style || /\b(outfit|look|wear|dress me|style me|what should)\b/i.test(t)) intent = "outfit";

  return { intent, occasion, style, anchor };
}
