import type { CategoryDef, CategoryGroup, Slot } from "@/lib/types";

export const CATEGORY_GROUPS: { key: CategoryGroup; label: string; blurb: string }[] = [
  { key: "tops", label: "Tops", blurb: "Shirts, knits & blouses" },
  { key: "outerwear", label: "Outerwear", blurb: "Blazers, coats & layers" },
  { key: "bottoms", label: "Bottoms", blurb: "Denim, trousers & skirts" },
  { key: "dresses", label: "Dresses", blurb: "From day to evening" },
  { key: "shoes", label: "Shoes", blurb: "Heels, flats & sneakers" },
  { key: "accessories", label: "Accessories", blurb: "Bags, jewelry & finishing touches" },
  { key: "beauty", label: "Beauty", blurb: "Signature scents" },
  { key: "other", label: "Other", blurb: "Active, swim & sleep" },
  { key: "custom", label: "Custom", blurb: "Your own categories" },
];

export const CATEGORIES: CategoryDef[] = [
  { slug: "shirts", label: "Shirts", group: "tops", slot: "top", formality: 4, warmth: 1 },
  { slug: "t-shirts", label: "T-Shirts", group: "tops", slot: "top", formality: 2, warmth: 1 },
  { slug: "blouses", label: "Blouses", group: "tops", slot: "top", formality: 4, warmth: 1 },
  { slug: "sweaters", label: "Sweaters", group: "tops", slot: "top", formality: 3, warmth: 3 },
  { slug: "hoodies", label: "Hoodies", group: "tops", slot: "top", formality: 1, warmth: 3 },
  { slug: "tank-tops", label: "Tank Tops", group: "tops", slot: "top", formality: 2, warmth: 0 },

  { slug: "blazers", label: "Blazers", group: "outerwear", slot: "outer", formality: 5, warmth: 2 },
  { slug: "jackets", label: "Jackets", group: "outerwear", slot: "outer", formality: 3, warmth: 3 },
  { slug: "coats", label: "Coats", group: "outerwear", slot: "outer", formality: 4, warmth: 5 },
  { slug: "cardigans", label: "Cardigans", group: "outerwear", slot: "outer", formality: 3, warmth: 2 },
  { slug: "abayas", label: "Abayas", group: "outerwear", slot: "outer", formality: 4, warmth: 2 },

  { slug: "jeans", label: "Jeans", group: "bottoms", slot: "bottom", formality: 2, warmth: 2 },
  { slug: "trousers", label: "Trousers", group: "bottoms", slot: "bottom", formality: 4, warmth: 2 },
  { slug: "leggings", label: "Leggings", group: "bottoms", slot: "bottom", formality: 1, warmth: 1 },
  { slug: "skirts", label: "Skirts", group: "bottoms", slot: "bottom", formality: 3, warmth: 1 },
  { slug: "shorts", label: "Shorts", group: "bottoms", slot: "bottom", formality: 1, warmth: 0 },

  { slug: "dresses", label: "Dresses", group: "dresses", slot: "dress", formality: 4, warmth: 1 },

  { slug: "sneakers", label: "Sneakers", group: "shoes", slot: "shoes", formality: 2, warmth: 1 },
  { slug: "heels", label: "Heels", group: "shoes", slot: "shoes", formality: 5, warmth: 0 },
  { slug: "boots", label: "Boots", group: "shoes", slot: "shoes", formality: 3, warmth: 2 },
  { slug: "flats", label: "Flats", group: "shoes", slot: "shoes", formality: 3, warmth: 0 },
  { slug: "sandals", label: "Sandals", group: "shoes", slot: "shoes", formality: 2, warmth: 0 },

  { slug: "hijabs", label: "Hijabs", group: "accessories", slot: "hijab", formality: 3, warmth: 1 },
  { slug: "bags", label: "Bags", group: "accessories", slot: "bag", formality: 3, warmth: 0 },
  { slug: "watches", label: "Watches", group: "accessories", slot: "watch", formality: 4, warmth: 0 },
  { slug: "jewelry", label: "Jewelry", group: "accessories", slot: "jewelry", formality: 4, warmth: 0 },
  { slug: "necklaces", label: "Necklaces", group: "accessories", slot: "jewelry", formality: 4, warmth: 0 },
  { slug: "rings", label: "Rings", group: "accessories", slot: "jewelry", formality: 4, warmth: 0 },
  { slug: "earrings", label: "Earrings", group: "accessories", slot: "jewelry", formality: 4, warmth: 0 },
  { slug: "bracelets", label: "Bracelets", group: "accessories", slot: "jewelry", formality: 3, warmth: 0 },
  { slug: "belts", label: "Belts", group: "accessories", slot: "belt", formality: 3, warmth: 0 },
  { slug: "scarves", label: "Scarves", group: "accessories", slot: "scarf", formality: 3, warmth: 2 },
  { slug: "sunglasses", label: "Sunglasses", group: "accessories", slot: "eyewear", formality: 3, warmth: 0 },

  { slug: "perfumes", label: "Perfumes", group: "beauty", slot: "fragrance", formality: 3, warmth: 0 },

  { slug: "socks", label: "Socks", group: "other", slot: "other", formality: 1, warmth: 1 },
  { slug: "sleepwear", label: "Sleepwear", group: "other", slot: "other", formality: 1, warmth: 1 },
  { slug: "sportswear", label: "Sportswear", group: "other", slot: "other", formality: 1, warmth: 1 },
  { slug: "swimwear", label: "Swimwear", group: "other", slot: "other", formality: 1, warmth: 0 },
];

const BY_SLUG = new Map(CATEGORIES.map((c) => [c.slug, c]));

let customCategories: CategoryDef[] = [];

/** Registered by the data layer so the engine can resolve user-defined categories. */
export function registerCustomCategories(defs: CategoryDef[]) {
  customCategories = defs;
}

export function allCategories(): CategoryDef[] {
  return [...CATEGORIES, ...customCategories];
}

export function getCategory(slug: string): CategoryDef {
  return (
    BY_SLUG.get(slug) ??
    customCategories.find((c) => c.slug === slug) ?? {
      slug,
      label: slug.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase()),
      group: "custom",
      slot: "other",
      formality: 3,
      warmth: 0,
      custom: true,
    }
  );
}

export function categoriesForGroup(group: CategoryGroup): CategoryDef[] {
  return allCategories().filter((c) => c.group === group);
}

export const SLOT_LABELS: Record<Slot, string> = {
  hijab: "Hijab",
  outer: "Outerwear",
  top: "Top",
  bottom: "Bottom",
  dress: "Dress",
  shoes: "Shoes",
  bag: "Bag",
  jewelry: "Jewelry",
  watch: "Watch",
  belt: "Belt",
  scarf: "Scarf",
  eyewear: "Eyewear",
  fragrance: "Fragrance",
  other: "Extra",
};

/** Order used when laying out an outfit, head to toe. */
export const SLOT_ORDER: Slot[] = [
  "hijab",
  "outer",
  "top",
  "dress",
  "bottom",
  "shoes",
  "bag",
  "jewelry",
  "watch",
  "belt",
  "scarf",
  "eyewear",
  "fragrance",
  "other",
];

/** Slots that can never be used to build a street outfit. */
export const NON_OUTFIT_CATEGORIES = new Set(["socks", "sleepwear", "swimwear"]);
