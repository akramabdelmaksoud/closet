/**
 * On-device outfit rating — works with no AI (offline, no credits). Reads the photo's palette,
 * scores the color story for this person, and finds pieces in their own closet that would finish it.
 */
import { getCategory } from "@/lib/constants/categories";
import { kindScore, verdictFor, type LookRating } from "@/lib/ai/rating";
import { WOMEN_ONLY_CATEGORIES, type Audience, type ProfileTraits } from "@/lib/profile/traits";
import type { ClothingItem } from "@/lib/types";
import { HARMONY_COPY, colorName, isNeutral, paletteHarmony } from "./color";
import { suggestHijabShades } from "./hijab";
import { isHijabFriendly } from "./modesty";
import { isInLaundry } from "@/lib/items/status";
import { undertoneMatch } from "./personal";

const FINISHING_SLOTS = ["hijab", "outer", "bag", "shoes", "jewelry", "scarf", "belt"];

/** Pieces from her closet that would complete the photographed look (best color harmony first). */
export function closetMatches(colors: string[], items: ClothingItem[], audience: Audience, count = 3): ClothingItem[] {
  const modest = audience === "hijab" || audience === "modest";
  const seen = new Set<string>();
  return items
    .filter((i) => {
      const slot = getCategory(i.category).slot;
      if (!FINISHING_SLOTS.includes(slot) || isInLaundry(i)) return false;
      if (slot === "hijab" && audience !== "hijab") return false;
      if (slot === "scarf" && audience === "hijab") return false;
      if (audience === "men" && WOMEN_ONLY_CATEGORIES.has(i.category)) return false;
      return !modest || isHijabFriendly(i);
    })
    .map((i) => ({ i, s: paletteHarmony([...colors, i.primaryColor]).score + (i.favorite ? 0.02 : 0) }))
    .sort((a, b) => b.s - a.s)
    .filter(({ i }) => {
      const slot = getCategory(i.category).slot;
      if (seen.has(slot)) return false;
      seen.add(slot);
      return true;
    })
    .slice(0, count)
    .map(({ i }) => i);
}

export function rateOnDevice(colors: string[], opts: { audience: Audience; traits?: ProfileTraits | null; closet: ClothingItem[] }): LookRating {
  const palette = colors.slice(0, 5);
  const harmony = paletteHarmony(palette);
  const chromatic = palette.filter((c) => !isNeutral(c));
  const undertone = opts.traits?.undertone;
  const face = palette.slice(0, 2);
  const toneFit = undertone ? face.reduce((s, c) => s + undertoneMatch(c, undertone), 0) / (face.length || 1) : 0.9;

  let raw = 52 + harmony.score * 36 + (toneFit - 0.85) * 28;
  if (chromatic.length > 3) raw -= 5;
  if (chromatic.length === 1) raw += 3;
  const score = kindScore(raw);

  const strengths: string[] = [HARMONY_COPY[harmony.dominantKind]];
  if (chromatic.length <= 1) strengths.push("A calm, cohesive palette that looks effortlessly put together");
  if (undertone && undertone !== "unsure" && undertone !== "neutral" && toneFit >= 0.95) strengths.push(`Shades that flatter your ${undertone} undertone`);

  const tweaks: LookRating["tweaks"] = [];
  const matches = closetMatches(palette, opts.closet, opts.audience, 2);
  if (harmony.dominantKind === "clash" || chromatic.length > 3) {
    tweaks.push({ tip: "Try letting one color lead and echo it once in a small accessory", why: "A single star color makes the whole look feel intentional." });
  } else if (chromatic.length === 0) {
    tweaks.push({ tip: "Try one soft accent — a bag, scarf or shoes in a color you love", why: "A touch of color gives a neutral look a lovely focal point." });
  }
  if (opts.audience === "hijab") {
    const shade = suggestHijabShades(palette, 1, undertone)[0];
    if (shade) tweaks.push({ tip: `A ${shade.shade.name.toLowerCase()} hijab would frame your face beautifully`, why: shade.why });
  }
  for (const m of matches) {
    if (tweaks.length >= 3) break;
    tweaks.push({ tip: `Your ${m.name} would tie this together`, why: `Its ${colorName(m.primaryColor).toLowerCase()} tone harmonizes with the outfit.` });
  }
  if (!tweaks.length) tweaks.push({ tip: "Honestly? Wear it as it is — maybe add your favorite fragrance", why: "The palette is already beautifully balanced." });

  return {
    score,
    verdict: verdictFor(score),
    headline: score >= 80 ? "Your colors work beautifully together!" : score >= 65 ? "A really nice look with a lovely base." : "Nice start — a couple of easy touches will lift it.",
    strengths: strengths.slice(0, 3),
    tweaks: tweaks.slice(0, 3),
    coverageNote: null,
    engine: "on-device",
  };
}
