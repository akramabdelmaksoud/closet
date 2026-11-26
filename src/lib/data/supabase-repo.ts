"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseBrowser } from "@/lib/supabase/client";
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
import { uid } from "@/lib/utils";
import { buildDemoCloset, withSeedImage } from "./demo-seed";
import type { Repo } from "./repo";
import { normalizeAvatar, type AvatarConfig } from "@/lib/avatar/model";
import type { ProfileTraits } from "@/lib/profile/traits";
import { audienceOf } from "@/lib/profile/traits";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

const toItem = (r: Row): ClothingItem => ({
  id: r.id,
  name: r.name,
  group: r.group_key,
  category: r.category,
  images: r.images ?? [],
  colors: r.colors ?? [],
  primaryColor: r.primary_color,
  pattern: r.pattern,
  tags: r.tags ?? [],
  seasons: r.seasons ?? ["all"],
  styles: r.styles ?? [],
  brand: r.brand,
  price: r.price == null ? null : Number(r.price),
  notes: r.notes,
  favorite: r.is_favorite,
  wearCount: r.wear_count,
  lastWornAt: r.last_worn_at,
  purchaseDate: r.purchase_date,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const fromItem = (i: ClothingItem, userId: string): Row => ({
  id: i.id,
  user_id: userId,
  name: i.name,
  group_key: i.group,
  category: i.category,
  images: i.images,
  colors: i.colors,
  primary_color: i.primaryColor,
  pattern: i.pattern,
  tags: i.tags,
  seasons: i.seasons,
  styles: i.styles,
  brand: i.brand ?? null,
  price: i.price ?? null,
  notes: i.notes ?? null,
  is_favorite: i.favorite,
  wear_count: i.wearCount,
  last_worn_at: i.lastWornAt ?? null,
  purchase_date: i.purchaseDate || null,
  created_at: i.createdAt,
});

const toOutfit = (r: Row): Outfit => ({
  id: r.id,
  name: r.name,
  itemIds: ((r.outfit_items ?? []) as Row[]).sort((a, b) => a.position - b.position).map((x) => x.item_id),
  occasion: r.occasion,
  style: r.style,
  score: r.score,
  notes: r.notes,
  favorite: r.is_favorite,
  isPublic: r.is_public,
  shareToken: r.share_token,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

function must<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export function createSupabaseRepo(): Repo {
  const sb: SupabaseClient = getSupabaseBrowser();
  let cachedUser: string | null = null;
  const userId = async () => {
    if (cachedUser) return cachedUser;
    const { data } = await sb.auth.getUser();
    if (!data.user) throw new Error("Not signed in");
    cachedUser = data.user.id;
    sb.auth.onAuthStateChange((_e, session) => {
      cachedUser = session?.user.id ?? null;
    });
    return cachedUser;
  };

  const repo: Repo = {
    mode: "supabase",

    async getProfile() {
      const id = await userId();
      const { data: auth } = await sb.auth.getUser();
      const r = must(await sb.from("profiles").select("*").eq("id", id).maybeSingle()) as Row | null;
      return {
        id,
        displayName: r?.display_name ?? "",
        avatarUrl: r?.avatar_url ?? null,
        preferredStyles: r?.preferred_styles ?? [],
        city: r?.city ?? null,
        latitude: r?.latitude ?? null,
        longitude: r?.longitude ?? null,
        currency: r?.currency ?? "USD",
        onboarded: r?.onboarded ?? false,
        // Personal style profile lives on the user's own auth record (no schema change; private to them).
        // Accounts created before personal profiles keep their hijab styling until they choose otherwise.
        traits: (auth.user?.user_metadata?.traits as ProfileTraits | undefined) ?? null,
        reminders: (auth.user?.user_metadata?.reminders as Profile["reminders"]) ?? null,
        wearsHijab: auth.user?.user_metadata?.traits
          ? (auth.user.user_metadata.traits as ProfileTraits).gender === "female" && (auth.user.user_metadata.traits as ProfileTraits).modesty === "hijab"
          : auth.user?.user_metadata?.wears_hijab !== false,
        email: auth.user?.email ?? null,
      } satisfies Profile;
    },
    async updateProfile(p) {
      const id = await userId();
      const row: Row = { id };
      if (p.displayName !== undefined) row.display_name = p.displayName;
      if (p.avatarUrl !== undefined) row.avatar_url = p.avatarUrl;
      if (p.preferredStyles !== undefined) row.preferred_styles = p.preferredStyles;
      if (p.city !== undefined) row.city = p.city;
      if (p.latitude !== undefined) row.latitude = p.latitude;
      if (p.longitude !== undefined) row.longitude = p.longitude;
      if (p.currency !== undefined) row.currency = p.currency;
      if (p.onboarded !== undefined) row.onboarded = p.onboarded;
      must(await sb.from("profiles").upsert(row));
      // Stored on the auth user so no schema change is required.
      if (p.wearsHijab !== undefined || p.traits !== undefined || p.reminders !== undefined) {
        const data: Row = {};
        if (p.reminders !== undefined) data.reminders = p.reminders;
        if (p.traits !== undefined) {
          data.traits = p.traits;
          data.wears_hijab = !!p.traits && p.traits.gender === "female" && p.traits.modesty === "hijab";
        } else if (p.wearsHijab !== undefined) data.wears_hijab = p.wearsHijab;
        const { error } = await sb.auth.updateUser({ data });
        if (error) throw new Error(error.message);
      }
      return repo.getProfile();
    },
    async getSettings() {
      const id = await userId();
      const r = must(await sb.from("settings").select("*").eq("user_id", id).maybeSingle()) as Row | null;
      return {
        temperatureUnit: r?.temperature_unit ?? "c",
        reduceMotion: r?.reduce_motion ?? false,
        notifications: r?.notifications ?? true,
        hemisphere: r?.hemisphere ?? "north",
      } satisfies Settings;
    },
    async updateSettings(p) {
      const id = await userId();
      const row: Row = { user_id: id };
      if (p.temperatureUnit !== undefined) row.temperature_unit = p.temperatureUnit;
      if (p.reduceMotion !== undefined) row.reduce_motion = p.reduceMotion;
      if (p.notifications !== undefined) row.notifications = p.notifications;
      if (p.hemisphere !== undefined) row.hemisphere = p.hemisphere;
      must(await sb.from("settings").upsert(row));
      return repo.getSettings();
    },

    async listCategories() {
      const id = await userId();
      const rows = must(await sb.from("categories").select("*").eq("user_id", id)) as Row[];
      return rows.map((r) => ({ slug: r.slug, label: r.label, group: r.group_key, slot: r.slot, formality: r.formality, warmth: r.warmth, custom: true }));
    },
    async addCategory(def: CategoryDef) {
      const id = await userId();
      must(await sb.from("categories").insert({ user_id: id, slug: def.slug, label: def.label, group_key: "custom", slot: def.slot, formality: def.formality, warmth: def.warmth }));
      return def;
    },

    async listItems() {
      await userId();
      const rows = must(await sb.from("clothes").select("*").order("created_at", { ascending: false })) as Row[];
      return rows.map(toItem).map(withSeedImage);
    },
    async saveItem(item) {
      const id = await userId();
      const row = must(await sb.from("clothes").upsert(fromItem(item, id)).select().single()) as Row;
      return toItem(row);
    },
    async deleteItem(itemId) {
      must(await sb.from("clothes").delete().eq("id", itemId));
    },
    async uploadImage(_dataUrl, blob) {
      const id = await userId();
      const path = `${id}/${uid()}.jpg`;
      must(await sb.storage.from("wardrobe").upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" }));
      return sb.storage.from("wardrobe").getPublicUrl(path).data.publicUrl;
    },
    async logWear(ids) {
      must(await sb.rpc("log_wear", { item_ids: ids }));
    },

    async listOutfits() {
      await userId();
      const rows = must(await sb.from("outfits").select("*, outfit_items(item_id, position)").order("created_at", { ascending: false })) as Row[];
      return rows.map(toOutfit);
    },
    async saveOutfit(o) {
      const id = await userId();
      must(
        await sb.from("outfits").upsert({
          id: o.id,
          user_id: id,
          name: o.name,
          occasion: o.occasion ?? null,
          style: o.style ?? null,
          score: o.score ?? null,
          notes: o.notes ?? null,
          is_favorite: o.favorite,
          created_at: o.createdAt,
        }),
      );
      must(await sb.from("outfit_items").delete().eq("outfit_id", o.id));
      if (o.itemIds.length) {
        must(await sb.from("outfit_items").insert(o.itemIds.map((item_id, position) => ({ outfit_id: o.id, item_id, user_id: id, position }))));
      }
      return { ...o, updatedAt: new Date().toISOString() };
    },
    async deleteOutfit(outfitId) {
      must(await sb.from("outfits").delete().eq("id", outfitId));
    },
    async shareOutfit(outfit) {
      const token = outfit.shareToken ?? `s_${uid().replace(/-/g, "").slice(0, 20)}`;
      must(await sb.from("outfits").update({ is_public: true, share_token: token }).eq("id", outfit.id));
      return token;
    },

    async listSchedules() {
      await userId();
      const rows = must(await sb.from("outfit_schedules").select("*")) as Row[];
      return rows.map((r) => ({ id: r.id, outfitId: r.outfit_id, date: r.date, note: r.note }));
    },
    async saveSchedule(s: OutfitSchedule) {
      const id = await userId();
      must(await sb.from("outfit_schedules").upsert({ id: s.id, user_id: id, outfit_id: s.outfitId, date: s.date, note: s.note ?? null }, { onConflict: "user_id,date" }));
      return s;
    },
    async deleteSchedule(sid) {
      must(await sb.from("outfit_schedules").delete().eq("id", sid));
    },

    async listBoards() {
      await userId();
      const rows = must(await sb.from("inspiration_boards").select("*").order("created_at", { ascending: false })) as Row[];
      return rows.map((r) => ({ id: r.id, name: r.name, description: r.description, inspoIds: r.inspo_ids ?? [], createdAt: r.created_at }));
    },
    async saveBoard(b: Moodboard) {
      const id = await userId();
      must(await sb.from("inspiration_boards").upsert({ id: b.id, user_id: id, name: b.name, description: b.description ?? null, inspo_ids: b.inspoIds, created_at: b.createdAt }));
      return b;
    },
    async deleteBoard(bid) {
      must(await sb.from("inspiration_boards").delete().eq("id", bid));
    },
    async listSavedInspo() {
      await userId();
      const rows = must(await sb.from("favorites").select("entity_id").eq("entity_type", "inspiration")) as Row[];
      return rows.map((r) => r.entity_id);
    },
    async toggleSavedInspo(inspoId) {
      const id = await userId();
      const existing = must(await sb.from("favorites").select("id").eq("entity_type", "inspiration").eq("entity_id", inspoId).maybeSingle()) as Row | null;
      if (existing) {
        must(await sb.from("favorites").delete().eq("id", existing.id));
        return false;
      }
      must(await sb.from("favorites").insert({ user_id: id, entity_type: "inspiration", entity_id: inspoId }));
      return true;
    },

    async listChat() {
      await userId();
      const rows = must(await sb.from("chat_history").select("*").order("created_at", { ascending: true }).limit(200)) as Row[];
      return rows.map((r) => ({ id: r.id, role: r.role, content: r.content, createdAt: r.created_at, outfit: r.payload?.outfit ?? null }));
    },
    async addChat(m: ChatMessage) {
      const id = await userId();
      must(await sb.from("chat_history").insert({ id: m.id, user_id: id, role: m.role, content: m.content, payload: m.outfit ? { outfit: m.outfit } : null, created_at: m.createdAt }));
    },
    async clearChat() {
      const id = await userId();
      must(await sb.from("chat_history").delete().eq("user_id", id));
    },

    async listNotifications() {
      await userId();
      const rows = must(await sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(50)) as Row[];
      return rows.map((r) => ({ id: r.id, kind: r.kind, title: r.title, body: r.body, href: r.href, readAt: r.read_at, createdAt: r.created_at }) satisfies AppNotification);
    },
    async addNotification(n) {
      const id = await userId();
      must(await sb.from("notifications").insert({ user_id: id, kind: n.kind, title: n.title, body: n.body ?? null, href: n.href ?? null }));
    },
    async markNotificationsRead() {
      const id = await userId();
      must(await sb.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", id).is("read_at", null));
    },

    async listDailyLooks() {
      await userId();
      const rows = must(await sb.from("daily_looks").select("id, look_date, path, created_at").order("look_date", { ascending: false }).limit(400)) as Row[];
      if (!rows.length) return [];
      // Private bucket: short-lived signed URLs, never public links.
      const { data: signed } = await sb.storage.from("daily-looks").createSignedUrls(rows.map((r) => r.path), 60 * 60);
      const urlByPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
      return rows.map((r): DailyLook => ({ id: r.id, date: r.look_date, createdAt: r.created_at, imageUrl: urlByPath.get(r.path) ?? "" }));
    },
    async addDailyLook(date, photo) {
      const id = await userId();
      const path = `${id}/${date}-${uid()}.jpg`;
      must(await sb.storage.from("daily-looks").upload(path, photo, { contentType: "image/jpeg", upsert: false }));
      const { data: row, error } = await sb.from("daily_looks").insert({ user_id: id, look_date: date, path }).select("id, look_date, created_at").single();
      if (error) {
        await sb.storage.from("daily-looks").remove([path]);
        throw new Error(error.code === "23505" ? "You've already posted today's look." : error.message);
      }
      const { data: signed } = await sb.storage.from("daily-looks").createSignedUrl(path, 60 * 60);
      return { id: row.id, date: row.look_date, createdAt: row.created_at, imageUrl: signed?.signedUrl ?? "" };
    },

    async getAvatar() {
      await userId();
      const { data: auth } = await sb.auth.getUser();
      const raw = auth.user?.user_metadata?.avatar as (Partial<AvatarConfig> & { id: string }) | undefined;
      if (!raw) return null;
      let photoUrl: string | null = null;
      if (raw.photoPath) {
        const { data } = await sb.storage.from("daily-looks").createSignedUrl(raw.photoPath, 60 * 60);
        photoUrl = data?.signedUrl ?? null;
      }
      return normalizeAvatar({ ...raw, photoUrl });
    },
    async saveAvatar(a) {
      // Stored on the user's own auth record (private to them). The photo URL is resolved on load.
      const { photoUrl: _url, ...rest } = a;
      const { error } = await sb.auth.updateUser({ data: { avatar: { ...rest, updatedAt: new Date().toISOString() } } });
      if (error) throw new Error(error.message);
      return a;
    },
    async setAvatarPhoto(a, photo) {
      const id = await userId();
      const old = a.photoPath;
      let photoPath: string | null = null;
      let photoUrl: string | null = null;
      if (photo) {
        // Private bucket, owner-only folder — the same protection as daily looks.
        photoPath = `${id}/avatar/${uid()}.jpg`;
        must(await sb.storage.from("daily-looks").upload(photoPath, photo, { contentType: "image/jpeg", upsert: false }));
        const { data } = await sb.storage.from("daily-looks").createSignedUrl(photoPath, 60 * 60);
        photoUrl = data?.signedUrl ?? null;
      }
      if (old && old !== photoPath) await sb.storage.from("daily-looks").remove([old]);
      const next = { ...a, photoPath, photoUrl };
      await repo.saveAvatar(next);
      return next;
    },

    async logRecommendation(rec) {
      const id = await userId();
      await sb.from("ai_recommendations").insert({ user_id: id, kind: rec.kind, context: rec.context, item_ids: rec.itemIds, score: rec.score, reasons: rec.reasons });
    },
    async seedDemo(opts) {
      const { items, outfits, schedules } = buildDemoCloset({ hijab: opts?.hijab, audience: opts?.audience ?? audienceOf(await repo.getProfile()) });
      const id = await userId();
      must(await sb.from("clothes").insert(items.map((i) => fromItem(i, id))));
      for (const o of outfits) await repo.saveOutfit(o);
      for (const s of schedules) await repo.saveSchedule(s);
    },
    async resetAll() {
      const id = await userId();
      for (const t of ["outfit_schedules", "outfit_items", "outfits", "clothes", "inspiration_boards", "favorites", "chat_history", "ai_recommendations"]) {
        must(await sb.from(t).delete().eq("user_id", id));
      }
    },
  };
  return repo;
}
