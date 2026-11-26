import type { Gender, ProfileTraits } from "@/lib/profile/traits";

export type Season = "spring" | "summer" | "autumn" | "winter" | "all";

export type StyleType =
  | "quiet-luxury"
  | "old-money"
  | "elegant"
  | "chic"
  | "casual"
  | "smart-casual"
  | "business"
  | "streetwear"
  | "minimalist"
  | "modern"
  | "modest"
  | "contemporary-luxury";

export type Occasion = "everyday" | "weekend" | "work" | "school" | "travel" | "dinner";

export type Pattern = "solid" | "striped" | "checked" | "floral" | "printed" | "textured";

export type CategoryGroup =
  | "tops"
  | "outerwear"
  | "bottoms"
  | "dresses"
  | "shoes"
  | "accessories"
  | "beauty"
  | "other"
  | "custom";

export type Slot =
  | "hijab"
  | "top"
  | "outer"
  | "bottom"
  | "dress"
  | "shoes"
  | "bag"
  | "jewelry"
  | "watch"
  | "belt"
  | "scarf"
  | "eyewear"
  | "fragrance"
  | "other";

export interface CategoryDef {
  slug: string;
  label: string;
  group: CategoryGroup;
  slot: Slot;
  /** 1 = loungewear … 5 = black tie */
  formality: number;
  /** 0 = none … 5 = winter coat */
  warmth: number;
  custom?: boolean;
}

export interface ClothingItem {
  id: string;
  name: string;
  group: CategoryGroup;
  category: string;
  images: string[];
  colors: string[];
  primaryColor: string;
  pattern: Pattern;
  tags: string[];
  seasons: Season[];
  styles: StyleType[];
  brand?: string | null;
  price?: number | null;
  notes?: string | null;
  favorite: boolean;
  wearCount: number;
  lastWornAt?: string | null;
  purchaseDate?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface Outfit {
  id: string;
  name: string;
  itemIds: string[];
  occasion?: Occasion | null;
  style?: StyleType | null;
  score?: number | null;
  notes?: string | null;
  favorite: boolean;
  isPublic?: boolean;
  shareToken?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OutfitSchedule {
  id: string;
  outfitId: string;
  /** YYYY-MM-DD */
  date: string;
  note?: string | null;
}

/** A live camera photo taken after getting ready — one per day, counts towards the streak. */
export interface DailyLook {
  id: string;
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  imageUrl: string;
  createdAt: string;
}

export interface Moodboard {
  id: string;
  name: string;
  description?: string | null;
  inspoIds: string[];
  createdAt: string;
}

export interface ReminderSettings {
  enabled: boolean;
  /** Local hour 0–23. */
  hour: number;
  tz: string;
  subscription?: { endpoint: string; keys?: { p256dh: string; auth: string } } | null;
  lastSent?: string | null;
}

export interface Profile {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
  preferredStyles: StyleType[];
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  currency: string;
  onboarded: boolean;
  /** Hijab styling mode: looks, inspiration and the stylist default to modest, hijab-friendly styling. */
  wearsHijab?: boolean;
  /** Personal style profile chosen at sign-up (gender, modesty, age, body, skin…). */
  traits?: ProfileTraits | null;
  /** Daily Look streak reminders (free web push), at a chosen local hour. */
  reminders?: ReminderSettings | null;
  email?: string | null;
}

export interface Settings {
  temperatureUnit: "c" | "f";
  reduceMotion: boolean;
  notifications: boolean;
  hemisphere: "north" | "south";
}

export interface AppNotification {
  id: string;
  kind: string;
  title: string;
  body?: string | null;
  href?: string | null;
  readAt?: string | null;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  outfit?: GeneratedOutfit | null;
}

export interface WeatherSnapshot {
  tempC: number;
  feelsLikeC: number;
  highC: number;
  lowC: number;
  code: number;
  condition: string;
  precipitationMm: number;
  precipitationChance: number;
  windKph: number;
  uvIndex: number;
  isDay: boolean;
  location: string;
}

export interface ScoreBreakdown {
  color: number;
  season: number;
  occasion: number;
  style: number;
  weather: number;
  balance: number;
}

export interface GeneratedOutfit {
  id: string;
  title: string;
  itemIds: string[];
  score: number;
  breakdown: ScoreBreakdown;
  reasons: string[];
  missing: string[];
  occasion: Occasion;
  style?: StyleType | null;
}

export interface RecommendationContext {
  occasion: Occasion;
  style?: StyleType | null;
  preferredStyles?: StyleType[];
  season?: Season;
  weather?: WeatherSnapshot | null;
  anchorId?: string | null;
  paletteBias?: string[];
  excludeIds?: string[];
  date?: Date;
  hemisphere?: "north" | "south";
  /** Modest styling: every piece must pass the coverage (hijab) check. */
  modest?: boolean;
  /** Hijab styling: modest + coordinates a hijab with every look. Defaults to `modest`. */
  hijab?: boolean;
  gender?: Gender;
  /** Personal traits (body shape, undertone, height, age, fit) used to flatter the wearer. */
  traits?: ProfileTraits | null;
}
