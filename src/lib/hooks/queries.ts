"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { getRepo, type RecommendationLog } from "@/lib/data/repo";
import type { AvatarConfig } from "@/lib/avatar/model";
import { isWishlist } from "@/lib/items/status";
import { registerCustomCategories } from "@/lib/constants/categories";
import type {
  CategoryDef,
  ChatMessage,
  ClothingItem,
  DailyLook,
  Moodboard,
  Outfit,
  OutfitSchedule,
  Profile,
  Settings,
  WeatherSnapshot,
} from "@/lib/types";
import type { Audience } from "@/lib/profile/traits";

export const qk = {
  profile: ["profile"] as const,
  settings: ["settings"] as const,
  categories: ["categories"] as const,
  items: ["items"] as const,
  outfits: ["outfits"] as const,
  schedules: ["schedules"] as const,
  boards: ["boards"] as const,
  savedInspo: ["savedInspo"] as const,
  chat: ["chat"] as const,
  notifications: ["notifications"] as const,
  dailyLooks: ["dailyLooks"] as const,
  avatar: ["avatar"] as const,
  weather: (key: string) => ["weather", key] as const,
};

export function useRepoMode() {
  return useQuery({ queryKey: ["repo-mode"], queryFn: async () => (await getRepo()).mode, staleTime: Infinity });
}

export function useProfile() {
  return useQuery({ queryKey: qk.profile, queryFn: async () => (await getRepo()).getProfile() });
}
export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: Partial<Profile>) => (await getRepo()).updateProfile(p),
    onSuccess: (data) => qc.setQueryData(qk.profile, data),
  });
}

export function useSettings() {
  return useQuery({ queryKey: qk.settings, queryFn: async () => (await getRepo()).getSettings() });
}
export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: Partial<Settings>) => (await getRepo()).updateSettings(p),
    onSuccess: (data) => qc.setQueryData(qk.settings, data),
  });
}

export function useCategories() {
  const q = useQuery({ queryKey: qk.categories, queryFn: async () => (await getRepo()).listCategories() });
  useEffect(() => {
    if (q.data) registerCustomCategories(q.data);
  }, [q.data]);
  return q;
}
export function useAddCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (def: CategoryDef) => (await getRepo()).addCategory(def),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.categories }),
  });
}

/** Pieces she owns (wishlist pieces are kept out of everything wardrobe-related). */
export function useItems() {
  useCategories();
  return useQuery({ queryKey: qk.items, queryFn: async () => (await getRepo()).listItems(), select: selectOwned });
}

/** Pieces on her wishlist (not owned yet). */
export function useWishlist() {
  useCategories();
  return useQuery({ queryKey: qk.items, queryFn: async () => (await getRepo()).listItems(), select: selectWishlist });
}
const selectOwned = (all: ClothingItem[]) => all.filter((i) => !isWishlist(i));
const selectWishlist = (all: ClothingItem[]) => all.filter(isWishlist);

export function useItem(id: string) {
  const q = useItems();
  return { ...q, data: q.data?.find((i) => i.id === id) };
}

export function useSaveItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (item: ClothingItem) => (await getRepo()).saveItem(item),
    onMutate: async (item) => {
      await qc.cancelQueries({ queryKey: qk.items });
      const prev = qc.getQueryData<ClothingItem[]>(qk.items);
      qc.setQueryData<ClothingItem[]>(qk.items, (list = []) => {
        const i = list.findIndex((x) => x.id === item.id);
        if (i === -1) return [item, ...list];
        const next = [...list];
        next[i] = item;
        return next;
      });
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(qk.items, ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: qk.items }),
  });
}

export function useDeleteItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await getRepo()).deleteItem(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.items });
      qc.invalidateQueries({ queryKey: qk.outfits });
    },
  });
}

export function useLogWear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => (await getRepo()).logWear(ids),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.items }),
  });
}

export function useOutfits() {
  return useQuery({ queryKey: qk.outfits, queryFn: async () => (await getRepo()).listOutfits() });
}
export function useSaveOutfit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (o: Outfit) => (await getRepo()).saveOutfit(o),
    onMutate: async (o) => {
      await qc.cancelQueries({ queryKey: qk.outfits });
      qc.setQueryData<Outfit[]>(qk.outfits, (list = []) => {
        const i = list.findIndex((x) => x.id === o.id);
        if (i === -1) return [o, ...list];
        const next = [...list];
        next[i] = o;
        return next;
      });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.outfits }),
  });
}
export function useDeleteOutfit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await getRepo()).deleteOutfit(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.outfits });
      qc.invalidateQueries({ queryKey: qk.schedules });
    },
  });
}

export function useSchedules() {
  return useQuery({ queryKey: qk.schedules, queryFn: async () => (await getRepo()).listSchedules() });
}
export function useSaveSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (s: OutfitSchedule) => (await getRepo()).saveSchedule(s),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.schedules }),
  });
}
export function useDeleteSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await getRepo()).deleteSchedule(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.schedules }),
  });
}

export function useBoards() {
  return useQuery({ queryKey: qk.boards, queryFn: async () => (await getRepo()).listBoards() });
}
export function useSaveBoard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (b: Moodboard) => (await getRepo()).saveBoard(b),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.boards }),
  });
}
export function useDeleteBoard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await getRepo()).deleteBoard(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.boards }),
  });
}
export function useSavedInspo() {
  return useQuery({ queryKey: qk.savedInspo, queryFn: async () => (await getRepo()).listSavedInspo() });
}
export function useToggleInspo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await getRepo()).toggleSavedInspo(id),
    onMutate: async (id) => {
      qc.setQueryData<string[]>(qk.savedInspo, (list = []) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.savedInspo }),
  });
}

export function useChat() {
  return useQuery({ queryKey: qk.chat, queryFn: async () => (await getRepo()).listChat() });
}
export function useAddChat() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (m: ChatMessage) => (await getRepo()).addChat(m),
    onMutate: (m) => {
      qc.setQueryData<ChatMessage[]>(qk.chat, (list = []) => [...list.filter((x) => x.id !== m.id), m]);
    },
  });
}
export function useClearChat() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => (await getRepo()).clearChat(),
    onSuccess: () => qc.setQueryData(qk.chat, []),
  });
}

export function useNotifications() {
  return useQuery({ queryKey: qk.notifications, queryFn: async () => (await getRepo()).listNotifications() });
}
export function useMarkNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => (await getRepo()).markNotificationsRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.notifications }),
  });
}

export async function logRecommendation(rec: RecommendationLog) {
  try {
    await (await getRepo()).logRecommendation(rec);
  } catch {
    // analytics only — never block the UI
  }
}

export function useDailyLooks() {
  // Signed photo URLs last an hour — refresh well before they expire.
  return useQuery({ queryKey: qk.dailyLooks, queryFn: async () => (await getRepo()).listDailyLooks(), staleTime: 20 * 60_000, refetchInterval: 45 * 60_000 });
}
export function useAddDailyLook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ date, photo }: { date: string; photo: Blob }) => (await getRepo()).addDailyLook(date, photo),
    onSuccess: (look) => qc.setQueryData<DailyLook[]>(qk.dailyLooks, (list = []) => [look, ...list.filter((l) => l.date !== look.date)]),
  });
}

export function useAvatar() {
  // The reference photo uses a 1-hour signed URL — refresh well before it expires.
  return useQuery({ queryKey: qk.avatar, queryFn: async () => (await getRepo()).getAvatar(), staleTime: 20 * 60_000 });
}
export function useSaveAvatar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: AvatarConfig) => (await getRepo()).saveAvatar(a),
    onSuccess: (a) => qc.setQueryData(qk.avatar, a),
  });
}
export function useSetAvatarPhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ avatar, photo }: { avatar: AvatarConfig; photo: Blob | null }) => (await getRepo()).setAvatarPhoto(avatar, photo),
    onSuccess: (a) => qc.setQueryData(qk.avatar, a),
  });
}

export function useSeedDemo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (opts?: { hijab?: boolean; audience?: Audience }) => (await getRepo()).seedDemo(opts),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useResetAll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => (await getRepo()).resetAll(),
    onSuccess: () => qc.invalidateQueries(),
  });
}

type Coords = { lat: number; lon: number } | null;

/** Weather from Open-Meteo via /api/weather, using saved coords → geolocation → city. */
export function useWeather() {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const coords: Coords = profile?.latitude != null && profile?.longitude != null ? { lat: profile.latitude, lon: profile.longitude } : null;
  const city = profile?.city ?? "";
  const key = coords ? `${coords.lat.toFixed(2)},${coords.lon.toFixed(2)}` : city || "auto";

  return useQuery({
    queryKey: qk.weather(key),
    enabled: !!profile,
    staleTime: 15 * 60_000,
    retry: 1,
    queryFn: async (): Promise<WeatherSnapshot> => {
      let c = coords;
      if (!c && !city && typeof navigator !== "undefined" && "geolocation" in navigator) {
        c = await new Promise<Coords>((resolve) =>
          navigator.geolocation.getCurrentPosition(
            (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
            () => resolve(null),
            { timeout: 6000, maximumAge: 30 * 60_000 },
          ),
        );
        if (c) update.mutate({ latitude: c.lat, longitude: c.lon });
      }
      const params = new URLSearchParams();
      if (c) {
        params.set("lat", String(c.lat));
        params.set("lon", String(c.lon));
      } else {
        params.set("city", city || "Paris");
      }
      const res = await fetch(`/api/weather?${params}`);
      if (!res.ok) throw new Error("Weather unavailable");
      return res.json();
    },
  });
}
