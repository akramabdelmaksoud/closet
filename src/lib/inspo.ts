import type { StyleType } from "@/lib/types";

export type InspoCategory =
  | "quiet-luxury"
  | "old-money"
  | "modern-elegant"
  | "travel"
  | "summer"
  | "winter"
  | "casual-chic"
  | "business-chic";

export const INSPO_CATEGORIES: { key: InspoCategory; label: string; style: StyleType }[] = [
  { key: "quiet-luxury", label: "Quiet Luxury", style: "quiet-luxury" },
  { key: "old-money", label: "Old Money", style: "old-money" },
  { key: "modern-elegant", label: "Modern Elegant", style: "elegant" },
  { key: "travel", label: "Travel Looks", style: "smart-casual" },
  { key: "summer", label: "Summer Looks", style: "chic" },
  { key: "winter", label: "Winter Looks", style: "minimalist" },
  { key: "casual-chic", label: "Casual Chic", style: "chic" },
  { key: "business-chic", label: "Business Chic", style: "business" },
];

export interface InspoLook {
  id: string;
  title: string;
  category: InspoCategory;
  palette: string[];
  pieces: { category: string; color: string; pattern?: "solid" | "striped" | "checked" | "floral" | "printed" | "textured" }[];
  note: string;
  height: "short" | "medium" | "tall";
}

/** Art-directed editorial looks — rendered as illustrated flat-lays with real palettes. */
export const INSPO: InspoLook[] = [
  { id: "ql-1", title: "Cashmere & Camel", category: "quiet-luxury", palette: ["#B98B55", "#EFE4CC", "#3A3D42"], pieces: [{ category: "coats", color: "#B98B55" }, { category: "sweaters", color: "#EFE4CC" }, { category: "trousers", color: "#3A3D42" }, { category: "flats", color: "#151515" }], note: "Tonal layers in noble fibers. No logos — the fabric speaks.", height: "tall" },
  { id: "ql-2", title: "Ivory Column", category: "quiet-luxury", palette: ["#F6F1E4", "#D9C6A5", "#C9A54A"], pieces: [{ category: "shirts", color: "#F6F1E4" }, { category: "trousers", color: "#EFE6D2" }, { category: "bags", color: "#D9C6A5" }, { category: "watches", color: "#C9A54A" }], note: "One color head to toe lengthens and quiets the silhouette.", height: "medium" },
  { id: "ql-3", title: "Charcoal Restraint", category: "quiet-luxury", palette: ["#3A3D42", "#8E9196", "#FAFAFA"], pieces: [{ category: "blazers", color: "#3A3D42" }, { category: "t-shirts", color: "#FAFAFA" }, { category: "trousers", color: "#8E9196" }, { category: "flats", color: "#111111" }], note: "Grey flannel and a crisp tee — the uniform of understatement.", height: "short" },
  { id: "om-1", title: "Riviera Navy", category: "old-money", palette: ["#1C2A4A", "#F6F1E4", "#C9A54A"], pieces: [{ category: "blazers", color: "#1C2A4A" }, { category: "shirts", color: "#FAFAFA" }, { category: "trousers", color: "#F6F1E4" }, { category: "flats", color: "#5A3A26" }], note: "Navy blazer, cream trousers, gold buttons. Timeless since 1955.", height: "tall" },
  { id: "om-2", title: "Equestrian Weekend", category: "old-money", palette: ["#5A3A26", "#EFE4CC", "#2E4A36"], pieces: [{ category: "sweaters", color: "#EFE4CC", pattern: "textured" }, { category: "jeans", color: "#2F4766" }, { category: "boots", color: "#5A3A26" }, { category: "scarves", color: "#2E4A36", pattern: "printed" }], note: "Cable knit, riding boots and a silk scarf knotted at the neck.", height: "medium" },
  { id: "om-3", title: "Country Club", category: "old-money", palette: ["#FAFAFA", "#1C2A4A", "#A3B49A"], pieces: [{ category: "sweaters", color: "#FAFAFA" }, { category: "skirts", color: "#1C2A4A" }, { category: "flats", color: "#FAFAFA" }, { category: "earrings", color: "#F3EEE6" }], note: "Pleated skirt, tennis whites and pearls.", height: "short" },
  { id: "me-1", title: "Emerald Evening", category: "modern-elegant", palette: ["#14B88F", "#111111", "#C9A54A"], pieces: [{ category: "blouses", color: "#14B88F" }, { category: "trousers", color: "#111111" }, { category: "heels", color: "#111111" }, { category: "necklaces", color: "#C9A54A" }], note: "A jewel-tone satin against black — modern glamour.", height: "tall" },
  { id: "me-2", title: "Royal Slip", category: "modern-elegant", palette: ["#246BFD", "#DFF8FF", "#C7CBD1"], pieces: [{ category: "dresses", color: "#246BFD" }, { category: "sandals", color: "#C7CBD1" }, { category: "bags", color: "#C7CBD1" }], note: "Cobalt silk with silver — cool, confident, unforgettable.", height: "medium" },
  { id: "me-3", title: "Sculpted Ivory", category: "modern-elegant", palette: ["#F1EADB", "#111111", "#D1AE52"], pieces: [{ category: "blazers", color: "#F1EADB" }, { category: "dresses", color: "#111111" }, { category: "heels", color: "#D9B8A0" }], note: "An oversized ivory blazer draped over a black column dress.", height: "short" },
  { id: "tr-1", title: "First Class", category: "travel", palette: ["#8E9196", "#111111", "#F7F7F5"], pieces: [{ category: "sweaters", color: "#8E9196" }, { category: "leggings", color: "#111111" }, { category: "sneakers", color: "#F7F7F5" }, { category: "bags", color: "#B98B55" }, { category: "sunglasses", color: "#6B4A2E", pattern: "printed" }], note: "Cashmere set, leather sneakers, an oversized tote. Arrive polished.", height: "tall" },
  { id: "tr-2", title: "Coastal Escape", category: "travel", palette: ["#F4F2EC", "#8AA6C8", "#D9C6A5"], pieces: [{ category: "t-shirts", color: "#F4F2EC", pattern: "striped" }, { category: "jeans", color: "#8AA6C8" }, { category: "sandals", color: "#C9A54A" }, { category: "bags", color: "#D9C6A5" }], note: "Breton stripes and faded denim — the seaside classic.", height: "medium" },
  { id: "tr-3", title: "City Break", category: "travel", palette: ["#C9A27A", "#FAFAFA", "#2F4766"], pieces: [{ category: "coats", color: "#C9A27A" }, { category: "t-shirts", color: "#FAFAFA" }, { category: "jeans", color: "#2F4766" }, { category: "sneakers", color: "#F7F7F5" }], note: "Trench, tee, jeans: three pieces, endless cities.", height: "short" },
  { id: "su-1", title: "Linen Siesta", category: "summer", palette: ["#F6F1E4", "#D9C6A5", "#C9A54A"], pieces: [{ category: "shirts", color: "#F6F1E4" }, { category: "shorts", color: "#D9C6A5" }, { category: "sandals", color: "#C9A54A" }, { category: "sunglasses", color: "#6B4A2E" }], note: "Breezy linen and gold — dress for the heat, not against it.", height: "medium" },
  { id: "su-2", title: "Garden Party", category: "summer", palette: ["#EFE4CC", "#14B88F", "#246BFD"], pieces: [{ category: "dresses", color: "#EFE4CC", pattern: "floral" }, { category: "flats", color: "#F3EEE6" }, { category: "bags", color: "#D9C6A5" }], note: "A floral midi with cream accessories keeps the print the hero.", height: "tall" },
  { id: "su-3", title: "Aqua Hour", category: "summer", palette: ["#8EF5D4", "#FAFAFA", "#C7CBD1"], pieces: [{ category: "tank-tops", color: "#8EF5D4" }, { category: "skirts", color: "#FAFAFA" }, { category: "sandals", color: "#C7CBD1" }, { category: "bracelets", color: "#C7CBD1" }], note: "Mint and white with silver — freshness you can see.", height: "short" },
  { id: "wi-1", title: "Snow Muse", category: "winter", palette: ["#FAFAFA", "#EFE4CC", "#8E9196"], pieces: [{ category: "coats", color: "#FAFAFA" }, { category: "sweaters", color: "#EFE4CC", pattern: "textured" }, { category: "trousers", color: "#8E9196" }, { category: "boots", color: "#3A3D42" }], note: "Winter whites — the most luxurious color of the cold season.", height: "tall" },
  { id: "wi-2", title: "Midnight Wool", category: "winter", palette: ["#1C2A4A", "#3A3D42", "#C9A54A"], pieces: [{ category: "coats", color: "#1C2A4A" }, { category: "sweaters", color: "#3A3D42" }, { category: "jeans", color: "#2F4766" }, { category: "boots", color: "#111111" }, { category: "scarves", color: "#C9A54A" }], note: "Navy over charcoal with a flash of gold at the collar.", height: "medium" },
  { id: "wi-3", title: "Chocolate Fireside", category: "winter", palette: ["#5A3A26", "#B98B55", "#EFE4CC"], pieces: [{ category: "cardigans", color: "#5A3A26" }, { category: "t-shirts", color: "#EFE4CC" }, { category: "skirts", color: "#B98B55" }, { category: "boots", color: "#5A3A26" }], note: "Brown is the new black — warm, rich, enveloping.", height: "short" },
  { id: "cc-1", title: "Paris Errands", category: "casual-chic", palette: ["#F4F2EC", "#1C2A4A", "#C9A27A"], pieces: [{ category: "t-shirts", color: "#F4F2EC", pattern: "striped" }, { category: "jeans", color: "#2F4766" }, { category: "flats", color: "#151515" }, { category: "bags", color: "#C9A27A" }], note: "The effortless French formula: stripes, denim, ballet flats.", height: "medium" },
  { id: "cc-2", title: "Sunday Leather", category: "casual-chic", palette: ["#161616", "#FAFAFA", "#8AA6C8"], pieces: [{ category: "jackets", color: "#161616" }, { category: "t-shirts", color: "#FAFAFA" }, { category: "jeans", color: "#8AA6C8" }, { category: "sneakers", color: "#F7F7F5" }], note: "A leather jacket instantly gives jeans and a tee intention.", height: "tall" },
  { id: "cc-3", title: "Aqua Knit", category: "casual-chic", palette: ["#8EF5D4", "#FAFAFA", "#2F4766"], pieces: [{ category: "cardigans", color: "#8EF5D4", pattern: "textured" }, { category: "t-shirts", color: "#FAFAFA" }, { category: "jeans", color: "#2F4766" }, { category: "flats", color: "#F3EEE6" }], note: "A soft color knit is the friendliest way to wear an accent.", height: "short" },
  { id: "bc-1", title: "Corner Office", category: "business-chic", palette: ["#111111", "#FAFAFA", "#C9A54A"], pieces: [{ category: "blazers", color: "#111111" }, { category: "shirts", color: "#FAFAFA" }, { category: "trousers", color: "#111111" }, { category: "heels", color: "#D9B8A0" }, { category: "watches", color: "#C9A54A" }], note: "Sharp black tailoring and a gold watch — authority, softly.", height: "tall" },
  { id: "bc-2", title: "Boardroom Blue", category: "business-chic", palette: ["#1C2A4A", "#DFF8FF", "#C7CBD1"], pieces: [{ category: "blazers", color: "#1C2A4A" }, { category: "blouses", color: "#DFF8FF" }, { category: "skirts", color: "#1C2A4A" }, { category: "heels", color: "#111111" }], note: "Ice-blue silk under navy suiting reads calm and precise.", height: "medium" },
  { id: "bc-3", title: "Camel Executive", category: "business-chic", palette: ["#B98B55", "#F6F1E4", "#5A3A26"], pieces: [{ category: "coats", color: "#B98B55" }, { category: "blouses", color: "#F6F1E4" }, { category: "trousers", color: "#EFE6D2" }, { category: "flats", color: "#5A3A26" }, { category: "bags", color: "#5A3A26" }], note: "Warm neutrals for a softer take on power dressing.", height: "short" },
];
