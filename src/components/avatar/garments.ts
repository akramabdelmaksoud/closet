/**
 * Turns a wardrobe piece into a drawable garment spec for the avatar (shape, length, sleeves, fit).
 * Reads the category plus name/tags ("maxi", "wide-leg", "cropped", "long sleeve"…).
 */
import { getCategory } from "@/lib/constants/categories";
import type { ClothingItem, Pattern, Slot } from "@/lib/types";

export type Sleeve = "long" | "three-quarter" | "short" | "none";
export type Neck = "crew" | "collar" | "v" | "scoop" | "hood" | "high";
export type LegStyle = "wide" | "straight" | "skinny" | "flare";
export type ShoeStyle = "sneaker" | "heel" | "boot" | "tall-boot" | "flat" | "loafer" | "sandal";
export type BagStyle = "tote" | "clutch" | "crossbody";

export interface GarmentSpec {
  id: string;
  name: string;
  slot: Slot;
  color: string;
  accent?: string;
  pattern: Pattern;
  kind: "top" | "trousers" | "shorts" | "skirt" | "dress" | "outer" | "shoes" | "bag" | "belt" | "necklace" | "earrings" | "watch" | "eyewear" | "scarf" | "hijab" | "other";
  /** Hem position as a fraction of body height (0 = top of head, 1 = floor). */
  hem: number;
  sleeve: Sleeve;
  neck: Neck;
  /** Extra room around the body, in px at scale. */
  ease: number;
  /** Extra width at the hem (skirts, wide legs, A-line). */
  flare: number;
  leg: LegStyle;
  open: boolean;
  shoe: ShoeStyle;
  bag: BagStyle;
  pleats: boolean;
}

const has = (t: string, re: RegExp) => re.test(t);

export function garmentSpec(item: Pick<ClothingItem, "id" | "name" | "category" | "tags" | "primaryColor" | "colors" | "pattern">): GarmentSpec {
  const cat = getCategory(item.category);
  const t = [item.name, ...(item.tags ?? [])].join(" ").toLowerCase();
  const loose = has(t, /\b(oversized|relaxed|loose|boxy|flowy|wide)\b/);
  const fitted = has(t, /\b(fitted|slim|skinny|bodycon|tight)\b/);
  const base: GarmentSpec = {
    id: item.id,
    name: item.name,
    slot: cat.slot,
    color: item.primaryColor,
    accent: item.colors?.[1],
    pattern: item.pattern ?? "solid",
    kind: "other",
    hem: 0.48,
    sleeve: "long",
    neck: "crew",
    ease: loose ? 10 : fitted ? 2 : 5,
    flare: 0,
    leg: "straight",
    open: false,
    shoe: "flat",
    bag: "tote",
    pleats: has(t, /\bpleat/),
  };
  const maxi = has(t, /\b(maxi|floor|ankle[- ]length|full[- ]length)\b/);
  const midi = has(t, /\bmidi\b/);
  const mini = has(t, /\b(mini|short)\b/) && !has(t, /short[- ]sleeve/);
  const longSleeve = has(t, /long[- ]?sleeve/);

  switch (cat.slot) {
    case "top": {
      const sleeve: Sleeve =
        item.category === "tank-tops" || has(t, /\b(sleeveless|cami|tank)\b/) ? "none"
          : longSleeve ? "long"
            : item.category === "t-shirts" || has(t, /\b(short[- ]sleeve|tee|t-shirt)\b/) ? "short"
              : has(t, /three[- ]quarter|3\/4/) ? "three-quarter" : "long";
      const neck: Neck = item.category === "hoodies" ? "hood" : ["shirts", "blouses"].includes(item.category) ? (has(t, /\bv[- ]?neck\b/) ? "v" : "collar") : item.category === "tank-tops" ? "scoop" : has(t, /turtle|mock|high[- ]neck/) ? "high" : "crew";
      const hem = has(t, /\bcrop/) ? 0.36 : has(t, /\b(tunic|longline|long)\b/) ? 0.6 : 0.5;
      return { ...base, kind: "top", sleeve, neck, hem, ease: item.category === "sweaters" || item.category === "hoodies" ? base.ease + 3 : base.ease };
    }
    case "bottom": {
      if (item.category === "skirts") {
        const hem = maxi ? 0.955 : mini ? 0.6 : midi ? 0.8 : 0.86;
        return { ...base, kind: "skirt", hem, flare: has(t, /\b(a[- ]line|pleat|flare|full|circle)\b/) ? 34 : has(t, /pencil|slip|straight/) ? 6 : 18 };
      }
      if (item.category === "shorts") return { ...base, kind: "shorts", hem: 0.62, flare: 8 };
      const leg: LegStyle = item.category === "leggings" || has(t, /\b(skinny|legging)/) ? "skinny" : has(t, /\b(wide|palazzo|pleated|trouser)/) || item.category === "trousers" ? (has(t, /\bstraight\b/) ? "straight" : "wide") : has(t, /\b(flare|boot[- ]cut)/) ? "flare" : "straight";
      return { ...base, kind: "trousers", hem: has(t, /\b(crop|ankle)\b/) ? 0.92 : 0.965, leg, ease: leg === "skinny" ? 1 : base.ease };
    }
    case "dress": {
      const hem = maxi || has(t, /\b(gown|abaya|kaftan|column)\b/) ? 0.96 : mini ? 0.6 : midi ? 0.8 : 0.84;
      const sleeve: Sleeve = has(t, /\b(slip|sleeveless|strap|cami)\b/) ? "none" : longSleeve || maxi || has(t, /modest/) ? "long" : "short";
      return { ...base, kind: "dress", hem, sleeve, neck: has(t, /\bv[- ]?neck|wrap\b/) ? "v" : "crew", flare: has(t, /\b(a[- ]line|flowy|full|garden|floral|tiered)\b/) || maxi ? 30 : has(t, /column|slip|bodycon|pencil/) ? 6 : 18 };
    }
    case "outer": {
      const kindHem =
        item.category === "abayas" || has(t, /\b(abaya|duster|maxi)\b/) ? 0.965
          : item.category === "coats" ? (has(t, /\b(long|maxi)\b/) ? 0.85 : 0.72)
            : item.category === "cardigans" ? (has(t, /\b(longline|long)\b/) ? 0.72 : 0.52)
              : item.category === "blazers" ? 0.53 : 0.49;
      return { ...base, kind: "outer", hem: kindHem, open: item.category !== "jackets" || has(t, /\bopen\b/), neck: item.category === "blazers" || item.category === "coats" ? "v" : "crew", ease: base.ease + 6, flare: item.category === "abayas" || item.category === "coats" ? 16 : 4 };
    }
    case "shoes": {
      const shoe: ShoeStyle = item.category === "sneakers" ? "sneaker" : item.category === "heels" ? "heel" : item.category === "boots" ? (has(t, /\b(knee|tall|riding)\b/) ? "tall-boot" : "boot") : item.category === "sandals" ? "sandal" : has(t, /loafer/) ? "loafer" : "flat";
      return { ...base, kind: "shoes", shoe };
    }
    case "bag":
      return { ...base, kind: "bag", bag: has(t, /\b(clutch|mini|evening)\b/) ? "clutch" : has(t, /\b(cross|shoulder|satchel)\b/) ? "crossbody" : "tote" };
    case "belt":
      return { ...base, kind: "belt" };
    case "jewelry":
      return { ...base, kind: item.category === "earrings" ? "earrings" : item.category === "necklaces" || has(t, /necklace|chain|pendant/) ? "necklace" : "other" };
    case "watch":
      return { ...base, kind: "watch" };
    case "eyewear":
      return { ...base, kind: "eyewear" };
    case "scarf":
      return { ...base, kind: "scarf" };
    case "hijab":
      return { ...base, kind: "hijab" };
    default:
      return base;
  }
}
