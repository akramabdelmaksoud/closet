import type { CategoryGroup, ClothingItem, Outfit, OutfitSchedule, Pattern, Season, StyleType } from "@/lib/types";
import { getCategory } from "@/lib/constants/categories";
import { todayISO, uid } from "@/lib/utils";
import { CLOSET_IMAGES, visibleImages } from "./image-manifest";
import { WOMEN_ONLY_CATEGORIES, type Audience } from "@/lib/profile/traits";

type SeedItem = {
  key: string;
  name: string;
  category: string;
  color: string;
  colors?: string[];
  pattern?: Pattern;
  seasons: Season[];
  styles: StyleType[];
  brand: string;
  price: number;
  wears: number;
  lastWornDaysAgo?: number;
  ageDays: number;
  tags?: string[];
  favorite?: boolean;
  notes?: string;
};

const SEED: SeedItem[] = [
  // Tops
  { key: "silk-shirt", name: "Ivory Silk Shirt", category: "shirts", color: "#F6F1E4", seasons: ["all"], styles: ["quiet-luxury", "elegant"], brand: "Maison Lune", price: 290, wears: 24, lastWornDaysAgo: 3, ageDays: 400, tags: ["silk", "work"], favorite: true },
  { key: "poplin", name: "Crisp White Poplin Shirt", category: "shirts", color: "#FAFAFA", seasons: ["all"], styles: ["minimalist", "old-money", "business"], brand: "Atelier Nord", price: 140, wears: 31, lastWornDaysAgo: 6, ageDays: 620, tags: ["cotton"] },
  { key: "breton", name: "Breton Stripe Tee", category: "t-shirts", color: "#F4F2EC", colors: ["#1C2A4A"], pattern: "striped", seasons: ["spring", "summer", "autumn"], styles: ["chic", "casual"], brand: "Côte Studio", price: 85, wears: 18, lastWornDaysAgo: 12, ageDays: 300, tags: ["cotton", "french"] },
  { key: "black-tee", name: "Essential Black Tee", category: "t-shirts", color: "#141414", seasons: ["all"], styles: ["minimalist", "casual", "streetwear"], brand: "Sable & Co", price: 45, wears: 42, lastWornDaysAgo: 2, ageDays: 700 },
  { key: "emerald-blouse", name: "Emerald Satin Blouse", category: "blouses", color: "#14B88F", seasons: ["spring", "autumn", "winter"], styles: ["elegant", "contemporary-luxury"], brand: "Veridian", price: 220, wears: 7, lastWornDaysAgo: 20, ageDays: 150, tags: ["satin", "evening"], favorite: true },
  { key: "cashmere", name: "Camel Cashmere Crewneck", category: "sweaters", color: "#B98B55", seasons: ["autumn", "winter"], styles: ["quiet-luxury", "old-money"], brand: "Highland Loom", price: 380, wears: 22, lastWornDaysAgo: 5, ageDays: 500, tags: ["cashmere"], favorite: true },
  { key: "cable", name: "Cream Cable Knit", category: "sweaters", color: "#EFE4CC", pattern: "textured", seasons: ["autumn", "winter"], styles: ["old-money", "casual"], brand: "Highland Loom", price: 260, wears: 15, lastWornDaysAgo: 9, ageDays: 420 },
  { key: "hoodie", name: "Heather Grey Hoodie", category: "hoodies", color: "#9A9DA2", seasons: ["autumn", "winter", "spring"], styles: ["streetwear", "casual"], brand: "Sable & Co", price: 95, wears: 19, lastWornDaysAgo: 4, ageDays: 260 },

  // Outerwear
  { key: "blazer", name: "Navy Double-Breasted Blazer", category: "blazers", color: "#1C2A4A", seasons: ["spring", "autumn", "winter"], styles: ["old-money", "business", "elegant"], brand: "Atelier Nord", price: 540, wears: 26, lastWornDaysAgo: 7, ageDays: 650, tags: ["tailoring"], favorite: true },
  { key: "ivory-blazer", name: "Ivory Oversized Blazer", category: "blazers", color: "#F1EADB", seasons: ["spring", "summer", "autumn"], styles: ["quiet-luxury", "modern", "chic"], brand: "Maison Lune", price: 480, wears: 9, lastWornDaysAgo: 18, ageDays: 210 },
  { key: "trench", name: "Classic Honey Trench", category: "coats", color: "#C9A27A", seasons: ["spring", "autumn"], styles: ["old-money", "chic", "quiet-luxury"], brand: "Heritage Mill", price: 720, wears: 21, lastWornDaysAgo: 10, ageDays: 900, favorite: true },
  { key: "wool-coat", name: "Charcoal Wool Coat", category: "coats", color: "#3A3D42", seasons: ["winter"], styles: ["minimalist", "business", "quiet-luxury"], brand: "Heritage Mill", price: 890, wears: 14, lastWornDaysAgo: 160, ageDays: 1000 },
  { key: "leather", name: "Black Leather Jacket", category: "jackets", color: "#161616", seasons: ["spring", "autumn"], styles: ["streetwear", "modern"], brand: "Rivet", price: 650, wears: 17, lastWornDaysAgo: 25, ageDays: 800 },
  { key: "cardigan", name: "Aqua Mohair Cardigan", category: "cardigans", color: "#8EF5D4", pattern: "textured", seasons: ["spring", "autumn"], styles: ["chic", "modern"], brand: "Veridian", price: 210, wears: 0, ageDays: 60, tags: ["mohair"] },

  // Bottoms
  { key: "dark-jeans", name: "Indigo Straight Jeans", category: "jeans", color: "#2F4766", seasons: ["all"], styles: ["casual", "smart-casual", "chic"], brand: "Rivet", price: 180, wears: 48, lastWornDaysAgo: 1, ageDays: 720, favorite: true },
  { key: "light-jeans", name: "Vintage Light Wash Jeans", category: "jeans", color: "#8AA6C8", seasons: ["spring", "summer"], styles: ["casual", "streetwear"], brand: "Rivet", price: 150, wears: 12, lastWornDaysAgo: 40, ageDays: 380 },
  { key: "trousers", name: "Black Wide-Leg Trousers", category: "trousers", color: "#151515", seasons: ["all"], styles: ["business", "minimalist", "elegant"], brand: "Atelier Nord", price: 260, wears: 29, lastWornDaysAgo: 3, ageDays: 540 },
  { key: "cream-trousers", name: "Cream Pleated Trousers", category: "trousers", color: "#EFE6D2", seasons: ["spring", "summer", "autumn"], styles: ["quiet-luxury", "old-money"], brand: "Maison Lune", price: 310, wears: 11, lastWornDaysAgo: 14, ageDays: 260 },
  { key: "pleated", name: "Navy Pleated Maxi Skirt", category: "skirts", color: "#22345A", seasons: ["autumn", "winter", "spring"], styles: ["modest", "old-money"], brand: "Heritage Mill", price: 230, wears: 1, lastWornDaysAgo: 200, ageDays: 400, tags: ["maxi"] },

  // Dresses
  { key: "lbd", name: "Black Maxi Column Dress", category: "dresses", color: "#111111", seasons: ["all"], styles: ["elegant", "minimalist", "contemporary-luxury"], brand: "Maison Lune", price: 620, wears: 10, lastWornDaysAgo: 16, ageDays: 500, tags: ["evening", "maxi", "long sleeve"], favorite: true },
  { key: "floral-midi", name: "Garden Floral Maxi Dress", category: "dresses", color: "#EFE4CC", colors: ["#14B88F", "#246BFD"], pattern: "floral", seasons: ["spring", "summer"], styles: ["chic", "modest"], brand: "Côte Studio", price: 260, wears: 5, lastWornDaysAgo: 60, ageDays: 280, tags: ["maxi", "long sleeve"] },

  // Shoes
  { key: "loafers", name: "Black Leather Loafers", category: "flats", color: "#151515", seasons: ["all"], styles: ["old-money", "business", "quiet-luxury"], brand: "Calzoleria", price: 420, wears: 38, lastWornDaysAgo: 2, ageDays: 760, favorite: true },
  { key: "white-sneakers", name: "White Leather Sneakers", category: "sneakers", color: "#F7F7F5", seasons: ["spring", "summer", "autumn"], styles: ["minimalist", "casual", "smart-casual"], brand: "Sable & Co", price: 160, wears: 44, lastWornDaysAgo: 1, ageDays: 600 },
  { key: "pumps", name: "Nude Pointed Pumps", category: "heels", color: "#D9B8A0", seasons: ["all"], styles: ["elegant", "business"], brand: "Calzoleria", price: 520, wears: 12, lastWornDaysAgo: 16, ageDays: 450 },
  { key: "boots", name: "Chocolate Ankle Boots", category: "boots", color: "#5A3A26", seasons: ["autumn", "winter"], styles: ["chic", "old-money"], brand: "Calzoleria", price: 480, wears: 20, lastWornDaysAgo: 8, ageDays: 520 },
  { key: "sandals", name: "Gold Strappy Sandals", category: "sandals", color: "#C9A54A", seasons: ["summer"], styles: ["elegant", "contemporary-luxury"], brand: "Oro Studio", price: 340, wears: 4, lastWornDaysAgo: 95, ageDays: 300 },

  // Accessories
  { key: "tote", name: "Tan Leather Tote", category: "bags", color: "#B98B55", seasons: ["all"], styles: ["quiet-luxury", "old-money", "business"], brand: "Pearl Row", price: 980, wears: 52, lastWornDaysAgo: 1, ageDays: 900, favorite: true },
  { key: "clutch", name: "Black Mini Shoulder Bag", category: "bags", color: "#141414", seasons: ["all"], styles: ["elegant", "chic", "contemporary-luxury"], brand: "Pearl Row", price: 1250, wears: 14, lastWornDaysAgo: 16, ageDays: 400 },
  { key: "watch", name: "Gold Tank Watch", category: "watches", color: "#C9A54A", seasons: ["all"], styles: ["old-money", "quiet-luxury", "elegant"], brand: "Horlogerie Vey", price: 2400, wears: 60, lastWornDaysAgo: 1, ageDays: 1100 },
  { key: "pearls", name: "Pearl Drop Earrings", category: "earrings", color: "#F3EEE6", seasons: ["all"], styles: ["elegant", "old-money"], brand: "Oro Studio", price: 180, wears: 27, lastWornDaysAgo: 3, ageDays: 650 },
  { key: "chain", name: "Gold Chain Necklace", category: "necklaces", color: "#D1AE52", seasons: ["all"], styles: ["chic", "modern", "contemporary-luxury"], brand: "Oro Studio", price: 320, wears: 33, lastWornDaysAgo: 2, ageDays: 580 },
  { key: "belt", name: "Cognac Leather Belt", category: "belts", color: "#8A5A34", seasons: ["all"], styles: ["old-money", "smart-casual"], brand: "Pearl Row", price: 140, wears: 16, lastWornDaysAgo: 11, ageDays: 700 },
  { key: "scarf", name: "Silk Equestrian Scarf", category: "scarves", color: "#1C2A4A", colors: ["#C9A54A"], pattern: "printed", seasons: ["autumn", "winter", "spring"], styles: ["old-money", "elegant"], brand: "Maison Lune", price: 260, wears: 3, lastWornDaysAgo: 140, ageDays: 360 },
  { key: "sunnies", name: "Tortoise Cat-Eye Sunglasses", category: "sunglasses", color: "#6B4A2E", pattern: "printed", seasons: ["spring", "summer"], styles: ["chic", "contemporary-luxury"], brand: "Côte Studio", price: 210, wears: 23, lastWornDaysAgo: 35, ageDays: 480 },
  { key: "perfume", name: "Neroli & Fig Eau de Parfum", category: "perfumes", color: "#DFF8FF", seasons: ["all"], styles: ["quiet-luxury", "elegant"], brand: "Maison Lune", price: 195, wears: 70, lastWornDaysAgo: 1, ageDays: 500 },
];

/** Added when hijab styling is on. */
const HIJAB_SEED: SeedItem[] = [
  { key: "hijab-silk", name: "Caramel Satin Hijab", category: "hijabs", color: "#B07A48", seasons: ["all"], styles: ["modest", "quiet-luxury", "elegant"], brand: "Maison Lune", price: 65, wears: 34, lastWornDaysAgo: 2, ageDays: 400, tags: ["satin"], favorite: true },
  { key: "hijab-chiffon", name: "Sage Satin Hijab", category: "hijabs", color: "#8FA89A", seasons: ["spring", "summer", "autumn"], styles: ["modest", "chic"], brand: "Veridian", price: 55, wears: 18, lastWornDaysAgo: 6, ageDays: 260, tags: ["satin"] },
  { key: "hijab-jersey", name: "Black Jersey Hijab", category: "hijabs", color: "#141414", seasons: ["all"], styles: ["modest", "minimalist", "business"], brand: "Sable & Co", price: 35, wears: 51, lastWornDaysAgo: 1, ageDays: 650, tags: ["jersey", "everyday"] },
  { key: "hijab-modal", name: "Ivory Chiffon Hijab", category: "hijabs", color: "#F4F0E8", seasons: ["all"], styles: ["modest", "elegant"], brand: "Maison Lune", price: 45, wears: 12, lastWornDaysAgo: 15, ageDays: 300, tags: ["chiffon", "evening"] },
  { key: "abaya", name: "Black Open Abaya", category: "abayas", color: "#151515", seasons: ["all"], styles: ["modest", "elegant", "minimalist"], brand: "Atelier Nord", price: 240, wears: 20, lastWornDaysAgo: 9, ageDays: 500, tags: ["maxi", "long sleeve"], favorite: true },
  { key: "maxi-skirt", name: "Charcoal Print Maxi Skirt", category: "skirts", color: "#34343A", pattern: "printed", seasons: ["all"], styles: ["modest", "chic"], brand: "Côte Studio", price: 120, wears: 14, lastWornDaysAgo: 12, ageDays: 280, tags: ["maxi"] },
  { key: "maxi-dress", name: "Midnight Maxi Dress", category: "dresses", color: "#22345A", seasons: ["autumn", "winter", "spring"], styles: ["modest", "elegant"], brand: "Veridian", price: 280, wears: 6, lastWornDaysAgo: 40, ageDays: 210, tags: ["maxi", "long sleeve"] },
  { key: "long-cardigan", name: "Cocoa Longline Cardigan", category: "cardigans", color: "#7B5136", pattern: "textured", seasons: ["autumn", "winter", "spring"], styles: ["modest", "casual", "old-money"], brand: "Highland Loom", price: 160, wears: 22, lastWornDaysAgo: 4, ageDays: 360, tags: ["long", "knit"] },
];

const HIJAB_OUTFITS: { name: string; keys: string[]; occasion: Outfit["occasion"]; style: StyleType; score: number; favorite?: boolean }[] = [
  { name: "Caramel Boardroom", keys: ["hijab-silk", "blazer", "silk-shirt", "cream-trousers", "loafers", "tote", "watch"], occasion: "work", style: "modest", score: 96, favorite: true },
  { name: "Midnight Supper", keys: ["hijab-modal", "maxi-dress", "pumps", "clutch", "pearls"], occasion: "dinner", style: "modest", score: 95 },
  { name: "Weekend in Cocoa", keys: ["hijab-jersey", "long-cardigan", "breton", "maxi-skirt", "white-sneakers", "tote"], occasion: "weekend", style: "modest", score: 93 },
];

const SEED_OUTFITS:{ name: string; keys: string[]; occasion: Outfit["occasion"]; style: StyleType; score: number; favorite?: boolean }[] = [
  { name: "Boardroom Poise", keys: ["blazer", "poplin", "trousers", "loafers", "tote", "watch", "pearls"], occasion: "work", style: "old-money", score: 96, favorite: true },
  { name: "Sunday Market", keys: ["breton", "dark-jeans", "white-sneakers", "tote", "sunnies"], occasion: "weekend", style: "chic", score: 93 },
  { name: "Candlelit Soirée", keys: ["lbd", "pumps", "clutch", "chain", "perfume"], occasion: "dinner", style: "elegant", score: 97, favorite: true },
  { name: "Quiet Autumn", keys: ["trench", "cashmere", "cream-trousers", "boots", "tote", "watch"], occasion: "everyday", style: "quiet-luxury", score: 95 },
];

const MEN_OUTFITS: { name: string; keys: string[]; occasion: Outfit["occasion"]; style: StyleType; score: number; favorite?: boolean }[] = [
  { name: "Boardroom Poise", keys: ["blazer", "poplin", "trousers", "loafers", "tote", "watch", "belt"], occasion: "work", style: "old-money", score: 95, favorite: true },
  { name: "Sunday Market", keys: ["breton", "dark-jeans", "white-sneakers", "sunnies"], occasion: "weekend", style: "casual", score: 92 },
  { name: "Quiet Autumn", keys: ["trench", "cashmere", "cream-trousers", "boots", "watch"], occasion: "everyday", style: "quiet-luxury", score: 94 },
];

/** Sample pieces that don't suit a men's closet (beyond womenswear categories). */
const NOT_FOR_MEN = new Set(["sandals", "clutch", "pearls", "cardigan"]);
/** Sample photos that show womenswear styling — men see the illustration instead. */
const NO_PHOTO_FOR_MEN = new Set(["trousers"]);

/** Photo for a sample piece by its name — used to upgrade closets seeded before photos existed. */
export const SEED_IMAGE_BY_NAME: Record<string, string> = Object.fromEntries(
  [...SEED, ...HIJAB_SEED].filter((s) => CLOSET_IMAGES[s.key]).map((s) => [s.name, CLOSET_IMAGES[s.key].src]),
);

export function withSeedImage<T extends { name: string; images: string[] }>(item: T): T {
  const images = visibleImages(item.images);
  if (images.length || !SEED_IMAGE_BY_NAME[item.name]) return images.length === item.images.length ? item : { ...item, images };
  return { ...item, images: [SEED_IMAGE_BY_NAME[item.name]] };
}

function daysAgo(n: number) {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

export function buildDemoCloset(opts: { hijab?: boolean; audience?: Audience } = {}) {
  const audience: Audience = opts.audience ?? (opts.hijab === false ? "women" : "hijab");
  const ids = new Map<string, string>();
  const pool =
    audience === "hijab" ? [...HIJAB_SEED, ...SEED]
      : audience === "modest" ? [...HIJAB_SEED.filter((x) => x.category !== "hijabs"), ...SEED]
        : audience === "men" ? SEED.filter((x) => !WOMEN_ONLY_CATEGORIES.has(x.category) && !NOT_FOR_MEN.has(x.key))
          : SEED;
  const items: ClothingItem[] = pool.map((s) => {
    const id = uid();
    ids.set(s.key, id);
    const group: CategoryGroup = getCategory(s.category).group;
    return {
      id,
      name: s.name,
      group,
      category: s.category,
      images: CLOSET_IMAGES[s.key] && !(audience === "men" && NO_PHOTO_FOR_MEN.has(s.key)) ? [CLOSET_IMAGES[s.key].src] : [],
      colors: [s.color, ...(s.colors ?? [])],
      primaryColor: s.color,
      pattern: s.pattern ?? "solid",
      tags: s.tags ?? [],
      seasons: s.seasons,
      styles: s.styles,
      brand: s.brand,
      price: s.price,
      notes: s.notes ?? null,
      favorite: !!s.favorite,
      wearCount: s.wears,
      lastWornAt: s.lastWornDaysAgo != null ? daysAgo(s.lastWornDaysAgo) : null,
      purchaseDate: daysAgo(s.ageDays + 5).slice(0, 10),
      createdAt: daysAgo(s.ageDays),
      updatedAt: daysAgo(Math.min(s.ageDays, s.lastWornDaysAgo ?? s.ageDays)),
    };
  });
  const now = new Date().toISOString();
  const looks = audience === "hijab" ? HIJAB_OUTFITS : audience === "modest" ? HIJAB_OUTFITS.map((o) => ({ ...o, keys: o.keys.filter((k) => !k.startsWith("hijab")) })) : audience === "men" ? MEN_OUTFITS : SEED_OUTFITS;
  const outfits: Outfit[] = looks.filter((o) => o.keys.filter((k) => ids.has(k)).length >= 3).map((o, i) => ({
    id: uid(),
    name: o.name,
    itemIds: o.keys.map((k) => ids.get(k)!).filter(Boolean),
    occasion: o.occasion,
    style: o.style,
    score: o.score,
    favorite: !!o.favorite,
    notes: null,
    createdAt: daysAgo(20 - i * 4),
    updatedAt: now,
  }));
  const tomorrow = new Date(Date.now() + 86_400_000);
  const inThree = new Date(Date.now() + 3 * 86_400_000);
  const dinner = outfits.find((o) => o.occasion === "dinner") ?? outfits[1];
  const schedules: OutfitSchedule[] = [];
  if (outfits[0]) schedules.push({ id: uid(), outfitId: outfits[0].id, date: todayISO(tomorrow), note: "Client presentation" });
  if (dinner && dinner !== outfits[0]) schedules.push({ id: uid(), outfitId: dinner.id, date: todayISO(inThree), note: "Dinner plans" });
  return { items, outfits, schedules };
}
