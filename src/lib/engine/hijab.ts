/**
 * Hijab styling intelligence — shade matching, drape styles and fabric guidance.
 */
import type { ClothingItem, Occasion } from "@/lib/types";
import type { Undertone } from "@/lib/profile/traits";
import { undertoneMatch } from "./personal";
import { colorDistance, hexToHsl, isNeutral, pairHarmony, paletteHarmony } from "./color";

export interface HijabShade {
  name: string;
  hex: string;
  mood: string;
}

/** A curated hijab shade library — the colors women actually reach for. */
export const HIJAB_SHADES: HijabShade[] = [
  { name: "Ivory", hex: "#F4F0E8", mood: "luminous, bridal-soft" },
  { name: "Nude", hex: "#D9B8A0", mood: "skin-warm and effortless" },
  { name: "Blush", hex: "#EBC3BE", mood: "romantic and fresh" },
  { name: "Dusty Rose", hex: "#C99595", mood: "soft vintage warmth" },
  { name: "Camel", hex: "#B98B55", mood: "quiet-luxury classic" },
  { name: "Taupe", hex: "#A39282", mood: "the perfect neutral" },
  { name: "Chocolate", hex: "#5A3A26", mood: "rich and grounding" },
  { name: "Sage", hex: "#8FA89A", mood: "calm, earthy chic" },
  { name: "Mint", hex: "#BFE6D6", mood: "airy and youthful" },
  { name: "Emerald", hex: "#14946F", mood: "jewel-tone statement" },
  { name: "Powder Blue", hex: "#BFD8EE", mood: "cool, icy elegance" },
  { name: "Navy", hex: "#1C2A4A", mood: "polished and timeless" },
  { name: "Lilac", hex: "#C3B3DD", mood: "dreamy and feminine" },
  { name: "Burgundy", hex: "#6D1F2F", mood: "deep evening glamour" },
  { name: "Charcoal", hex: "#3A3D42", mood: "sleek and modern" },
  { name: "Black", hex: "#141414", mood: "ultimate chic" },
];

export interface ShadeMatch {
  shade: HijabShade;
  score: number;
  why: string;
}

/**
 * Ranks hijab shades for an outfit palette. The hijab frames the face, so it
 * should harmonize with the outfit — tonal, a flattering neutral, or a confident complement.
 */
export function suggestHijabShades(outfitColors: string[], count = 6, undertone?: Undertone | null): ShadeMatch[] {
  // The hijab sits right at the face: shades that suit her undertone get a gentle boost.
  const flatter = (hex: string) => (undertone ? (undertoneMatch(hex, undertone) - 0.86) * 30 : 0);
  if (!outfitColors.length) {
    return HIJAB_SHADES.map((shade) => ({ shade, score: Math.round(80 + flatter(shade.hex)), why: "A versatile favorite" }))
      .sort((a, b) => b.score - a.score)
      .slice(0, count);
  }
  return HIJAB_SHADES.map((shade) => {
    const harmony = paletteHarmony([...outfitColors, shade.hex]).score;
    const pairs = outfitColors.map((c) => pairHarmony(c, shade.hex));
    const tonal = Math.min(...outfitColors.map((c) => colorDistance(c, shade.hex))) < 90;
    const best = pairs.sort((a, b) => b.score - a.score)[0];
    // Avoid a hijab identical to a large garment unless intentionally monochrome.
    const sameAsMain = colorDistance(outfitColors[0], shade.hex) < 35;
    let score = harmony * 70 + (best?.score ?? 0.7) * 25 + (tonal ? 5 : 0) - (sameAsMain ? 4 : 0) + flatter(shade.hex);
    if (isNeutral(shade.hex) && outfitColors.filter((c) => !isNeutral(c)).length >= 2) score += 4;
    const why = tonal
      ? "Tonal with your outfit — elongating and serene"
      : isNeutral(shade.hex)
        ? "A soft neutral that frames the face"
        : best?.kind === "complementary"
          ? "Confident complementary contrast"
          : best?.kind === "analogous"
            ? "Harmonious analogous color"
            : "Balances the palette beautifully";
    return { shade, score: Math.round(Math.min(99, score)), why };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, count);
}

/** Which of the user's own hijabs suit an outfit best. */
export function rankOwnHijabs(hijabs: ClothingItem[], outfitColors: string[]) {
  return hijabs
    .map((h) => ({ item: h, score: Math.round(paletteHarmony([...outfitColors, h.primaryColor]).score * 100) }))
    .sort((a, b) => b.score - a.score);
}

export interface DrapeStyle {
  key: string;
  name: string;
  occasions: Occasion[];
  fabric: string;
  steps: string[];
  vibe: string;
}

export const DRAPE_STYLES: DrapeStyle[] = [
  { key: "classic", name: "Classic Wrap", occasions: ["everyday", "work", "school"], fabric: "Jersey or modal", vibe: "Neat, secure, all-day polished", steps: ["Center the hijab with one side longer", "Pin under the chin", "Wrap the long side over the head and pin at the opposite temple", "Let the end fall softly over the shoulder"] },
  { key: "loose", name: "Loose Drape", occasions: ["weekend", "everyday", "travel"], fabric: "Chiffon or cotton voile", vibe: "Airy, effortless, romantic", steps: ["Place over an underscarf with ends uneven", "Pin lightly at the neck", "Drape the long end loosely across the chest", "Leave volume at the crown for softness"] },
  { key: "side", name: "Side-Pinned", occasions: ["work", "dinner"], fabric: "Satin or crepe", vibe: "Sleek, tailored, editorial", steps: ["Wrap snugly around the face", "Gather both ends at one side", "Pin at the ear with a pearl pin", "Let both ends cascade down one shoulder"] },
  { key: "turban", name: "Turban Style", occasions: ["weekend", "dinner"], fabric: "Jersey", vibe: "Bold, fashion-forward, modern", steps: ["Wear a full-coverage underscarf or neck cover", "Cross the ends at the nape", "Twist and bring to the front", "Tuck the ends neatly at the back"] },
  { key: "layered", name: "Layered Chiffon", occasions: ["dinner"], fabric: "Double chiffon or silk", vibe: "Soft layers for evenings & weddings", steps: ["Use a long chiffon hijab", "Create one loose layer around the face", "Add a second drape across the chest", "Finish with a delicate brooch"] },
  { key: "sport", name: "Sporty Wrap", occasions: ["travel", "weekend"], fabric: "Breathable jersey", vibe: "Secure and comfortable on the move", steps: ["Start with a fitted underscarf", "Wrap once around the neck", "Tuck both ends into the neckline", "No pins needed — perfect for travel"] },
];

export function drapeFor(occasion: Occasion): DrapeStyle {
  return DRAPE_STYLES.find((d) => d.occasions[0] === occasion) ?? DRAPE_STYLES.find((d) => d.occasions.includes(occasion)) ?? DRAPE_STYLES[0];
}

export function fabricFor(feelsLikeC: number | null | undefined): { fabric: string; tip: string } {
  if (feelsLikeC == null) return { fabric: "Jersey or modal", tip: "The everyday all-rounder — soft, opaque and pin-friendly." };
  if (feelsLikeC >= 27) return { fabric: "Cotton voile or chiffon", tip: "Light, breathable layers keep you cool — choose light shades to reflect the sun." };
  if (feelsLikeC >= 18) return { fabric: "Modal or chiffon", tip: "Fluid fabrics that breathe and drape beautifully." };
  if (feelsLikeC >= 8) return { fabric: "Jersey", tip: "Warm, stretchy and secure — ideal under a coat collar." };
  return { fabric: "Wool-blend or cashmere", tip: "Wrap twice around the neck for warmth; skip the scarf." };
}

export function isLightShade(hex: string) {
  return hexToHsl(hex).l > 0.7;
}
