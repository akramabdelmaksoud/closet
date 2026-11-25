import type { StyleType } from "@/lib/types";
import { WOMEN_ONLY_CATEGORIES, type Audience } from "@/lib/profile/traits";

export type InspoCategory =
  | "hijabi"
  | "khaki-coded"
  | "cool-blue"
  | "poetcore"
  | "glamoratti"
  | "lace"
  | "suede-blue"
  | "quiet-luxury"
  | "old-money"
  | "modern-elegant"
  | "travel"
  | "summer"
  | "winter"
  | "casual-chic"
  | "business-chic";

const ALL_CATEGORIES: { key: InspoCategory; label: string; style: StyleType; trending?: boolean; blurb?: string }[] = [
  { key: "hijabi", label: "Hijabi Edit", style: "modest", blurb: "Modest, hijab-first styling for every occasion." },
  { key: "khaki-coded", label: "Khaki Coded", style: "quiet-luxury", trending: true, blurb: "Khaki is the new neutral — trenches, utility and tonal sand." },
  { key: "cool-blue", label: "Cool Blue", style: "minimalist", trending: true, blurb: "Icy, frosted blues from tailoring to knitwear." },
  { key: "poetcore", label: "Poetcore", style: "old-money", trending: true, blurb: "Scholarly layers: chunky knits, worn blazers, aged leather." },
  { key: "glamoratti", label: "Glamoratti", style: "contemporary-luxury", trending: true, blurb: "80s luxury is back — power shoulders and gilded nights." },
  { key: "lace", label: "Lace Details", style: "elegant", trending: true, blurb: "Lace moves to collars, blouses and evening slips." },
  { key: "suede-blue", label: "Suede & Electric Blue", style: "modern", trending: true, blurb: "Oversized suede and a hit of electric blue." },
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
  /** Styled with a hijab — featured first and collected in the Hijabi Edit. */
  hijabi?: boolean;
}

/** Art-directed editorial looks — rendered as illustrated flat-lays with real palettes. */
/** Trend sources the 2026 edit is based on. */
export const TREND_SOURCES = [
  { label: "Pinterest Predicts 2026", url: "https://business.pinterest.com/en-in/pinterest-predicts/" },
  { label: "Paris & Milan AW26 street style", url: "https://www.divoboutique.com/en-cn/blogs/news/paris-fashion-week-fashion-trends-autumn-winter" },
];

const ALL_LOOKS: InspoLook[] = [
  { id: "hj-1", title: "Mustard Street Muse", category: "hijabi", hijabi: true, palette: ["#D9A33A", "#F4F0E8", "#5A3A26"], pieces: [{ category: "hijabs", color: "#F4F0E8" }, { category: "dresses", color: "#D9A33A" }, { category: "flats", color: "#5A3A26" }, { category: "bags", color: "#B98B55" }], note: "A flowing mustard maxi with a cream hijab — sunshine, modestly.", height: "tall" },
  { id: "hj-2", title: "Hijabi Boardroom", category: "hijabi", hijabi: true, palette: ["#C9A27A", "#111111", "#EFE4CC"], pieces: [{ category: "hijabs", color: "#C9A27A" }, { category: "blazers", color: "#111111" }, { category: "blouses", color: "#EFE4CC" }, { category: "trousers", color: "#EFE4CC" }], note: "A sand hijab framing sharp black tailoring — quiet authority.", height: "short" },
  { id: "hj-3", title: "Silver Soirée", category: "hijabi", hijabi: true, palette: ["#C7CBD1", "#F4F0E8", "#8E9196"], pieces: [{ category: "hijabs", color: "#F4F0E8" }, { category: "dresses", color: "#C7CBD1", pattern: "textured" }, { category: "heels", color: "#C7CBD1" }, { category: "earrings", color: "#F3EEE6" }], note: "A lace-textured gown with a chiffon hijab for evening grace.", height: "tall" },
  { id: "hj-4", title: "Rose Weekend", category: "hijabi", hijabi: true, palette: ["#D88A9A", "#FAFAFA", "#111111"], pieces: [{ category: "hijabs", color: "#D88A9A" }, { category: "cardigans", color: "#FAFAFA" }, { category: "skirts", color: "#111111" }, { category: "bags", color: "#111111" }], note: "A blush hijab lifts an easy monochrome weekend look.", height: "medium" },
  { id: "hj-6", title: "Seaside Linen", category: "hijabi", hijabi: true, palette: ["#EBC3BE", "#9CC9F2", "#F6F1E4"], pieces: [{ category: "hijabs", color: "#EBC3BE" }, { category: "shirts", color: "#F6F1E4" }, { category: "skirts", color: "#9CC9F2" }, { category: "sandals", color: "#C9A54A" }], note: "Breathable chiffon and linen layers for summer by the sea.", height: "tall" },
  { id: "hj-7", title: "Bosphorus Wanderer", category: "hijabi", hijabi: true, palette: ["#C8323C", "#1C2A4A", "#EFE4CC"], pieces: [{ category: "hijabs", color: "#C8323C", pattern: "printed" }, { category: "coats", color: "#1C2A4A" }, { category: "trousers", color: "#EFE4CC" }, { category: "sneakers", color: "#F7F7F5" }], note: "A printed headscarf is the travel accent that photographs beautifully.", height: "short" },
  { id: "hj-8", title: "Embroidered Abaya", category: "hijabi", hijabi: true, palette: ["#111111", "#C9A54A", "#F4F0E8"], pieces: [{ category: "hijabs", color: "#111111" }, { category: "abayas", color: "#111111", pattern: "printed" }, { category: "heels", color: "#111111" }, { category: "bags", color: "#C9A54A" }], note: "Gold embroidery on a black abaya — heirloom elegance.", height: "tall" },
  { id: "hq-ql", title: "Caramel Column", category: "quiet-luxury", hijabi: true, palette: ["#B07A48", "#FAFAFA", "#D9C6A5"], pieces: [{ category: "hijabs", color: "#B07A48" }, { category: "shirts", color: "#FAFAFA" }, { category: "trousers", color: "#D9C6A5" }, { category: "flats", color: "#5A3A26" }], note: "A caramel satin hijab with a crisp white shirt — quiet luxury, beautifully framed.", height: "tall" },
  { id: "hq-me", title: "Garden Gown", category: "modern-elegant", hijabi: true, palette: ["#8E93B5", "#F4F0E8", "#C7CBD1"], pieces: [{ category: "hijabs", color: "#C7CBD1" }, { category: "dresses", color: "#8E93B5", pattern: "floral" }, { category: "heels", color: "#C7CBD1" }], note: "A flowing printed gown with a soft grey hijab — modern romance.", height: "tall" },
  { id: "hq-cc", title: "Old Town Stroll", category: "casual-chic", hijabi: true, palette: ["#1C2A4A", "#4B5A3A", "#EFE4CC"], pieces: [{ category: "hijabs", color: "#1C2A4A" }, { category: "shirts", color: "#EFE4CC" }, { category: "skirts", color: "#4B5A3A" }, { category: "flats", color: "#5A3A26" }], note: "A navy hijab, olive maxi skirt and easy shirt — effortless and photogenic.", height: "tall" },
  { id: "hq-pc", title: "Hijabi Poet", category: "poetcore", hijabi: true, palette: ["#2E4A4A", "#B98B55", "#EFE4CC"], pieces: [{ category: "hijabs", color: "#B98B55" }, { category: "cardigans", color: "#2E4A4A", pattern: "textured" }, { category: "skirts", color: "#EFE4CC" }, { category: "bags", color: "#7B5136" }], note: "Camel hijab, deep knit and a book in hand — poetcore, beautifully modest.", height: "medium" },
  { id: "hq-gl", title: "Rouge Lace Glam", category: "glamoratti", hijabi: true, palette: ["#C8323C", "#EBC3BE", "#C9A54A"], pieces: [{ category: "hijabs", color: "#EBC3BE" }, { category: "dresses", color: "#C8323C", pattern: "floral" }, { category: "heels", color: "#C9A54A" }, { category: "earrings", color: "#C9A54A" }], note: "Red lace and a blush hijab — maximal glamour, fully covered.", height: "short" },
  { id: "hq-lc", title: "Silver Lace Layers", category: "lace", hijabi: true, palette: ["#C7CBD1", "#8E9196", "#F4F0E8"], pieces: [{ category: "hijabs", color: "#8E9196" }, { category: "blouses", color: "#C7CBD1", pattern: "floral" }, { category: "skirts", color: "#F4F0E8" }], note: "A long-sleeve lace top under a soft grey hijab — the trend, done modestly.", height: "tall" },
  { id: "hq-sd", title: "Denim & Drape", category: "suede-blue", hijabi: true, palette: ["#8AA6C8", "#111111", "#1C2A4A"], pieces: [{ category: "hijabs", color: "#1C2A4A" }, { category: "jackets", color: "#8AA6C8" }, { category: "skirts", color: "#111111" }, { category: "boots", color: "#111111" }], note: "A denim jacket over a black maxi skirt, hat and hijab — street style with soul.", height: "tall" },
  { id: "kc-1", title: "Khaki Trench Uniform", category: "khaki-coded", palette: ["#B5A27A", "#EFE4CC", "#6B5A3E"], pieces: [{ category: "coats", color: "#B5A27A" }, { category: "sweaters", color: "#EFE4CC" }, { category: "trousers", color: "#B5A27A" }, { category: "flats", color: "#5A3A26" }], note: "Head-to-toe khaki in three textures — the new neutral, worn tonally.", height: "tall" },
  { id: "kc-2", title: "Soft Utility", category: "khaki-coded", palette: ["#A89A6E", "#FAFAFA", "#3A3D42"], pieces: [{ category: "jackets", color: "#A89A6E" }, { category: "t-shirts", color: "#FAFAFA" }, { category: "trousers", color: "#A89A6E" }, { category: "sneakers", color: "#F7F7F5" }], note: "A field jacket and drawstring trousers — utility, refined.", height: "medium" },
  { id: "cb-1", title: "Ice Blue Tailoring", category: "cool-blue", palette: ["#BFD8EE", "#FAFAFA", "#C7CBD1"], pieces: [{ category: "blazers", color: "#BFD8EE" }, { category: "t-shirts", color: "#FAFAFA" }, { category: "trousers", color: "#BFD8EE" }, { category: "flats", color: "#C7CBD1" }], note: "A frosted-blue suit with silver accents reads crisp and modern.", height: "tall" },
  { id: "cb-2", title: "Frost Knit", category: "cool-blue", palette: ["#9CC9F2", "#F6F1E4", "#FAFAFA"], pieces: [{ category: "sweaters", color: "#9CC9F2", pattern: "textured" }, { category: "skirts", color: "#F6F1E4" }, { category: "boots", color: "#FAFAFA" }], note: "Powder-blue knit with winter cream — soft, cool, luminous.", height: "short" },
  { id: "pc-1", title: "Library Poet", category: "poetcore", palette: ["#6B4A2E", "#EFE4CC", "#2E4A36"], pieces: [{ category: "blazers", color: "#6B4A2E", pattern: "textured" }, { category: "sweaters", color: "#EFE4CC", pattern: "textured" }, { category: "skirts", color: "#2E4A36", pattern: "checked" }, { category: "flats", color: "#5A3A26" }, { category: "bags", color: "#7B5136" }], note: "Tweed over a chunky knit, a plaid skirt and a slouchy satchel.", height: "tall" },
  { id: "pc-2", title: "Aged Leather", category: "poetcore", palette: ["#7B5136", "#DFF8FF", "#5A3A26"], pieces: [{ category: "jackets", color: "#7B5136" }, { category: "shirts", color: "#DFF8FF" }, { category: "trousers", color: "#5A3A26" }, { category: "boots", color: "#3A2618" }], note: "Worn-in leather and an oxford shirt — the romantic academic.", height: "medium" },
  { id: "gl-1", title: "Power Shoulder", category: "glamoratti", palette: ["#111111", "#C8323C", "#C9A54A"], pieces: [{ category: "blazers", color: "#111111" }, { category: "dresses", color: "#C8323C" }, { category: "heels", color: "#111111" }, { category: "earrings", color: "#C9A54A" }], note: "Strong shoulders, a red dress and big gold — 80s luxury reborn.", height: "tall" },
  { id: "gl-2", title: "Gilded Night", category: "glamoratti", palette: ["#C9A54A", "#111111", "#F3EEE6"], pieces: [{ category: "dresses", color: "#C9A54A", pattern: "textured" }, { category: "heels", color: "#111111" }, { category: "necklaces", color: "#D1AE52" }], note: "Sequins and statement jewelry. More is more.", height: "medium" },
  { id: "lc-1", title: "Lace Collar", category: "lace", palette: ["#FAFAFA", "#111111", "#C7CBD1"], pieces: [{ category: "blouses", color: "#FAFAFA", pattern: "floral" }, { category: "trousers", color: "#111111" }, { category: "flats", color: "#111111" }], note: "A lace blouse against black tailoring — romance with edge.", height: "short" },
  { id: "lc-2", title: "Lace & Leather", category: "lace", palette: ["#111111", "#161616", "#C9A54A"], pieces: [{ category: "dresses", color: "#111111", pattern: "floral" }, { category: "jackets", color: "#161616" }, { category: "boots", color: "#111111" }], note: "A black lace slip toughened with a leather jacket and boots.", height: "tall" },
  { id: "sd-1", title: "Oversized Suede", category: "suede-blue", palette: ["#A8754A", "#2F4766", "#5A3A26"], pieces: [{ category: "jackets", color: "#A8754A", pattern: "textured" }, { category: "t-shirts", color: "#FAFAFA" }, { category: "jeans", color: "#2F4766" }, { category: "boots", color: "#5A3A26" }], note: "A slouchy suede jacket with contemporary denim — AW26's easiest win.", height: "medium" },
  { id: "sd-2", title: "Electric Blue Accent", category: "suede-blue", palette: ["#111111", "#FAFAFA", "#1F4FFF"], pieces: [{ category: "coats", color: "#111111" }, { category: "t-shirts", color: "#FAFAFA" }, { category: "trousers", color: "#111111" }, { category: "bags", color: "#1F4FFF" }], note: "All black, then one shot of electric blue — the street-style trick.", height: "tall" },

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

export { ALL_LOOKS, ALL_CATEGORIES };

const MODEST_BLOCKED = new Set(["shorts", "tank-tops", "swimwear"]);

/**
 * The looks each person sees, based on their style profile:
 *  hijab → only looks styled with a hijab · modest → no shorts/tank tops ·
 *  women → everything (hijabi looks first) · men → looks without womenswear pieces.
 */
export function looksFor(audience: Audience): InspoLook[] {
  switch (audience) {
    case "hijab":
      return ALL_LOOKS.filter((l) => l.hijabi);
    case "modest":
      return ALL_LOOKS.filter((l) => !l.pieces.some((p) => MODEST_BLOCKED.has(p.category)));
    case "men":
      return ALL_LOOKS.filter((l) => !l.hijabi && !l.pieces.some((p) => WOMEN_ONLY_CATEGORIES.has(p.category) || p.category === "sandals"));
    default:
      return ALL_LOOKS;
  }
}

export function categoriesFor(audience: Audience) {
  const looks = looksFor(audience);
  return ALL_CATEGORIES.filter((c) => looks.some((l) => l.category === c.key));
}

/** Hijab-first default list (kept for places without a profile). */
export const INSPO: InspoLook[] = looksFor("hijab");
export const INSPO_CATEGORIES = ALL_CATEGORIES;
