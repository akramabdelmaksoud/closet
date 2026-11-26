"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { del, get, set } from "idb-keyval";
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
import { encodeShare, uid } from "@/lib/utils";
import { buildDemoCloset, withSeedImage } from "./demo-seed";
import { normalizeAvatar, type AvatarConfig } from "@/lib/avatar/model";
import { buildSharePayload, type RecommendationLog, type Repo } from "./repo";
import { audienceOf } from "@/lib/profile/traits";

interface LocalDb {
  profile: Profile;
  settings: Settings;
  categories: CategoryDef[];
  items: ClothingItem[];
  outfits: Outfit[];
  schedules: OutfitSchedule[];
  boards: Moodboard[];
  savedInspo: string[];
  chat: ChatMessage[];
  notifications: AppNotification[];
  recommendations: (RecommendationLog & { id: string; createdAt: string })[];
}

const initial = (): LocalDb => ({
  profile: {
    id: "local",
    displayName: "",
    avatarUrl: null,
    preferredStyles: [],
    city: null,
    currency: "USD",
    onboarded: false,
    wearsHijab: true,
  },
  settings: { temperatureUnit: "c", reduceMotion: false, notifications: true, hemisphere: "north" },
  categories: [],
  items: [],
  outfits: [],
  schedules: [],
  boards: [],
  savedInspo: [],
  chat: [],
  notifications: [
    {
      id: uid(),
      kind: "welcome",
      title: "Welcome to RR Closet",
      body: "You're in Demo Mode — everything stays privately on this device.",
      href: "/home",
      readAt: null,
      createdAt: new Date().toISOString(),
    },
  ],
  recommendations: [],
});

const idbStorage = createJSONStorage<LocalDb>(() => ({
  getItem: async (name) => (await get<string>(name)) ?? null,
  setItem: (name, value) => set(name, value),
  removeItem: (name) => del(name),
}));

const useLocalDb = create<LocalDb>()(
  persist(() => initial(), {
    name: "rr-closet-db",
    version: 1,
    storage: idbStorage,
    skipHydration: true,
  }),
);

let hydration: Promise<void> | null = null;
function ready(): Promise<void> {
  if (!hydration) {
    hydration = new Promise<void>((resolve) => {
      if (useLocalDb.persist.hasHydrated()) return resolve();
      const unsub = useLocalDb.persist.onFinishHydration(() => {
        unsub();
        resolve();
      });
      void useLocalDb.persist.rehydrate();
    });
  }
  return hydration;
}

const db = () => useLocalDb.getState();
const patch = (p: Partial<LocalDb> | ((s: LocalDb) => Partial<LocalDb>)) => useLocalDb.setState(p);

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) return [item, ...list];
  const next = [...list];
  next[i] = item;
  return next;
}

/* Daily Look photos live in their own IndexedDB key (as Blobs) so the main db stays small. */
const LOOKS_KEY = "rr-daily-looks";
const AVATAR_KEY = "rr-avatar";
const AVATAR_PHOTO_KEY = "rr-avatar-photo";
let avatarPhotoUrl: string | null = null;
type StoredLook = { id: string; date: string; createdAt: string; photo: Blob };
const lookUrls = new Map<string, string>();
const lookUrl = (l: StoredLook) => {
  if (!lookUrls.has(l.id)) lookUrls.set(l.id, URL.createObjectURL(l.photo));
  return lookUrls.get(l.id)!;
};
const toLook = (l: StoredLook): DailyLook => ({ id: l.id, date: l.date, createdAt: l.createdAt, imageUrl: lookUrl(l) });

/** Hijab styling follows the personal profile once one is chosen. */
function withHijab(p: Profile): Profile {
  return p.traits ? { ...p, wearsHijab: p.traits.gender === "female" && p.traits.modesty === "hijab" } : { ...p, wearsHijab: p.wearsHijab !== false };
}

export function createLocalRepo(): Repo {
  return {
    mode: "local",
    async getProfile() { await ready(); return withHijab(db().profile); },
    async updateProfile(p) { await ready(); patch((s) => ({ profile: withHijab({ ...s.profile, ...p }) })); return withHijab(db().profile); },
    async getSettings() { await ready(); return db().settings; },
    async updateSettings(p) { await ready(); patch((s) => ({ settings: { ...s.settings, ...p } })); return db().settings; },

    async listCategories() { await ready(); return db().categories; },
    async addCategory(def) { await ready(); patch((s) => ({ categories: [...s.categories.filter((c) => c.slug !== def.slug), def] })); return def; },

    async listItems() { await ready(); return db().items.map(withSeedImage); },
    async saveItem(item) {
      await ready();
      const saved = { ...item, updatedAt: new Date().toISOString() };
      patch((s) => ({ items: upsert(s.items, saved) }));
      return saved;
    },
    async deleteItem(id) {
      await ready();
      patch((s) => ({
        items: s.items.filter((i) => i.id !== id),
        outfits: s.outfits.map((o) => ({ ...o, itemIds: o.itemIds.filter((x) => x !== id) })),
      }));
    },
    async uploadImage(dataUrl) { return dataUrl; },
    async logWear(ids) {
      await ready();
      const now = new Date().toISOString();
      patch((s) => ({ items: s.items.map((i) => (ids.includes(i.id) ? { ...i, wearCount: i.wearCount + 1, lastWornAt: now } : i)) }));
    },

    async listOutfits() { await ready(); return db().outfits; },
    async saveOutfit(o) {
      await ready();
      const saved = { ...o, updatedAt: new Date().toISOString() };
      patch((s) => ({ outfits: upsert(s.outfits, saved) }));
      return saved;
    },
    async deleteOutfit(id) {
      await ready();
      patch((s) => ({ outfits: s.outfits.filter((o) => o.id !== id), schedules: s.schedules.filter((x) => x.outfitId !== id) }));
    },
    async shareOutfit(outfit, items) {
      return encodeShare(buildSharePayload(outfit, items));
    },

    async listSchedules() { await ready(); return db().schedules; },
    async saveSchedule(sc) {
      await ready();
      patch((s) => ({ schedules: [...s.schedules.filter((x) => x.date !== sc.date && x.id !== sc.id), sc] }));
      return sc;
    },
    async deleteSchedule(id) { await ready(); patch((s) => ({ schedules: s.schedules.filter((x) => x.id !== id) })); },

    async listBoards() { await ready(); return db().boards; },
    async saveBoard(b) { await ready(); patch((s) => ({ boards: upsert(s.boards, b) })); return b; },
    async deleteBoard(id) { await ready(); patch((s) => ({ boards: s.boards.filter((b) => b.id !== id) })); },
    async listSavedInspo() { await ready(); return db().savedInspo; },
    async toggleSavedInspo(id) {
      await ready();
      const has = db().savedInspo.includes(id);
      patch((s) => ({ savedInspo: has ? s.savedInspo.filter((x) => x !== id) : [...s.savedInspo, id] }));
      return !has;
    },

    async listChat() { await ready(); return db().chat; },
    async addChat(m) { await ready(); patch((s) => ({ chat: [...s.chat, m].slice(-200) })); },
    async clearChat() { await ready(); patch({ chat: [] }); },

    async listNotifications() { await ready(); return db().notifications; },
    async addNotification(n) {
      await ready();
      patch((s) => ({ notifications: [{ ...n, id: uid(), createdAt: new Date().toISOString() }, ...s.notifications].slice(0, 50) }));
    },
    async markNotificationsRead() {
      await ready();
      const now = new Date().toISOString();
      patch((s) => ({ notifications: s.notifications.map((n) => ({ ...n, readAt: n.readAt ?? now })) }));
    },

    async listDailyLooks() {
      const looks = (await get<StoredLook[]>(LOOKS_KEY)) ?? [];
      return looks.sort((a, b) => b.date.localeCompare(a.date)).map(toLook);
    },
    async addDailyLook(date, photo) {
      const looks = (await get<StoredLook[]>(LOOKS_KEY)) ?? [];
      if (looks.some((l) => l.date === date)) throw new Error("You've already posted today's look.");
      const look: StoredLook = { id: uid(), date, createdAt: new Date().toISOString(), photo };
      await set(LOOKS_KEY, [...looks, look]);
      return toLook(look);
    },

    async getAvatar() {
      const a = await get<AvatarConfig>(AVATAR_KEY);
      if (!a) return null;
      const photo = await get<Blob>(AVATAR_PHOTO_KEY);
      if (photo && !avatarPhotoUrl) avatarPhotoUrl = URL.createObjectURL(photo);
      return normalizeAvatar({ ...a, photoUrl: photo ? avatarPhotoUrl : null });
    },
    async saveAvatar(a) {
      const { photoUrl: _url, ...rest } = a;
      await set(AVATAR_KEY, rest);
      return { ...a };
    },
    async setAvatarPhoto(a, photo) {
      if (avatarPhotoUrl) URL.revokeObjectURL(avatarPhotoUrl);
      avatarPhotoUrl = null;
      if (photo) {
        await set(AVATAR_PHOTO_KEY, photo);
        avatarPhotoUrl = URL.createObjectURL(photo);
      } else await del(AVATAR_PHOTO_KEY);
      const next = { ...a, photoPath: photo ? "local" : null, photoUrl: avatarPhotoUrl };
      await this.saveAvatar(next);
      return next;
    },

    async logRecommendation(rec) {
      await ready();
      patch((s) => ({ recommendations: [{ ...rec, id: uid(), createdAt: new Date().toISOString() }, ...s.recommendations].slice(0, 100) }));
    },
    async seedDemo(opts) {
      await ready();
      const { items, outfits, schedules } = buildDemoCloset({ hijab: opts?.hijab, audience: opts?.audience ?? audienceOf(withHijab(db().profile)) });
      patch((s) => ({ items: [...items, ...s.items], outfits: [...outfits, ...s.outfits], schedules: [...schedules, ...s.schedules] }));
    },
    async resetAll() {
      await ready();
      useLocalDb.setState(initial(), true);
      await del(LOOKS_KEY);
      await del(AVATAR_KEY);
      await del(AVATAR_PHOTO_KEY);
    },
  };
}
