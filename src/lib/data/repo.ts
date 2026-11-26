import type {
  AppNotification,
  CategoryDef,
  ChatMessage,
  ClothingItem,
  DailyLook,
  Moodboard,
  Outfit,
  OutfitSchedule,
  Profile,
  Settings,
} from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { AvatarConfig } from "@/lib/avatar/model";
import type { Audience } from "@/lib/profile/traits";

export interface RecommendationLog {
  kind: string;
  context: Record<string, unknown>;
  itemIds: string[];
  score: number;
  reasons: string[];
}

export interface SharedOutfitPayload {
  n: string;
  o?: string | null;
  s?: number | null;
  st?: string | null;
  i: { n: string; c: string; g: string; h: string; p: string; b?: string | null; img?: string | null }[];
}

/** One interface, two backends: Supabase (cloud) or IndexedDB (Demo Mode). */
export interface Repo {
  mode: "local" | "supabase";
  getProfile(): Promise<Profile>;
  updateProfile(patch: Partial<Profile>): Promise<Profile>;
  getSettings(): Promise<Settings>;
  updateSettings(patch: Partial<Settings>): Promise<Settings>;

  listCategories(): Promise<CategoryDef[]>;
  addCategory(def: CategoryDef): Promise<CategoryDef>;

  listItems(): Promise<ClothingItem[]>;
  saveItem(item: ClothingItem): Promise<ClothingItem>;
  deleteItem(id: string): Promise<void>;
  uploadImage(dataUrl: string, blob: Blob): Promise<string>;
  logWear(itemIds: string[]): Promise<void>;

  listOutfits(): Promise<Outfit[]>;
  saveOutfit(outfit: Outfit): Promise<Outfit>;
  deleteOutfit(id: string): Promise<void>;
  shareOutfit(outfit: Outfit, items: ClothingItem[]): Promise<string>;

  listSchedules(): Promise<OutfitSchedule[]>;
  saveSchedule(s: OutfitSchedule): Promise<OutfitSchedule>;
  deleteSchedule(id: string): Promise<void>;

  listBoards(): Promise<Moodboard[]>;
  saveBoard(b: Moodboard): Promise<Moodboard>;
  deleteBoard(id: string): Promise<void>;
  listSavedInspo(): Promise<string[]>;
  toggleSavedInspo(inspoId: string): Promise<boolean>;

  listChat(): Promise<ChatMessage[]>;
  addChat(m: ChatMessage): Promise<void>;
  clearChat(): Promise<void>;

  listNotifications(): Promise<AppNotification[]>;
  addNotification(n: Omit<AppNotification, "id" | "createdAt">): Promise<void>;
  markNotificationsRead(): Promise<void>;

  /** Daily Look streak — photos come only from the live camera. */
  listDailyLooks(): Promise<DailyLook[]>;
  addDailyLook(date: string, photo: Blob): Promise<DailyLook>;

  /** The user's avatar (digital twin) for outfit try-on — private to them. */
  getAvatar(): Promise<AvatarConfig | null>;
  saveAvatar(a: AvatarConfig): Promise<AvatarConfig>;
  /** Stores the private reference photo used by the AI photo try-on; returns the updated avatar. */
  setAvatarPhoto(a: AvatarConfig, photo: Blob | null): Promise<AvatarConfig>;

  logRecommendation(rec: RecommendationLog): Promise<void>;
  seedDemo(opts?: { hijab?: boolean; audience?: Audience }): Promise<void>;
  resetAll(): Promise<void>;
}

let repoPromise: Promise<Repo> | null = null;

export function getRepo(): Promise<Repo> {
  if (!repoPromise) {
    repoPromise = isSupabaseConfigured
      ? import("./supabase-repo").then((m) => m.createSupabaseRepo())
      : import("./local-repo").then((m) => m.createLocalRepo());
  }
  return repoPromise;
}

export function buildSharePayload(outfit: Outfit, items: ClothingItem[]): SharedOutfitPayload {
  return {
    n: outfit.name,
    o: outfit.occasion,
    s: outfit.score,
    st: outfit.style,
    i: outfit.itemIds
      .map((id) => items.find((x) => x.id === id))
      .filter((x): x is ClothingItem => !!x)
      .map((x) => ({
        n: x.name,
        c: x.category,
        g: x.group,
        h: x.primaryColor,
        p: x.pattern,
        b: x.brand,
        img: x.images[0]?.startsWith("http") ? x.images[0] : null,
      })),
  };
}
