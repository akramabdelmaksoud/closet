/**
 * Piece status stored as reserved tags — no database change needed, and it syncs everywhere.
 *   status:laundry   → in the wash: kept in the wardrobe but never suggested
 *   status:wishlist  → not owned yet: lives on the wishlist, never in the wardrobe
 *   wish:link:<url>  → where to buy it (wishlist only)
 */
import type { ClothingItem } from "@/lib/types";

export const LAUNDRY_TAG = "status:laundry";
export const WISHLIST_TAG = "status:wishlist";
const LINK_PREFIX = "wish:link:";

type Tagged = Pick<ClothingItem, "tags">;

export const isInLaundry = (i: Tagged) => i.tags.includes(LAUNDRY_TAG);
export const isWishlist = (i: Tagged) => i.tags.includes(WISHLIST_TAG);

/** Tags shown to people (reserved status tags are hidden). */
export const visibleTags = (tags: string[]) => tags.filter((t) => !t.startsWith("status:") && !t.startsWith("wish:"));

export function withLaundry<T extends ClothingItem>(item: T, inWash: boolean): T {
  const tags = item.tags.filter((t) => t !== LAUNDRY_TAG);
  return { ...item, tags: inWash ? [...tags, LAUNDRY_TAG] : tags };
}

export function wishLink(i: Tagged): string | null {
  const t = i.tags.find((x) => x.startsWith(LINK_PREFIX));
  return t ? t.slice(LINK_PREFIX.length) : null;
}

export function wishTags(link?: string | null): string[] {
  const clean = link?.trim();
  return [WISHLIST_TAG, ...(clean && /^https?:\/\//i.test(clean) ? [`${LINK_PREFIX}${clean}`] : [])];
}

/** Moves a wishlist piece into the wardrobe ("I bought it"). */
export function markBought<T extends ClothingItem>(item: T): T {
  return { ...item, tags: item.tags.filter((t) => t !== WISHLIST_TAG && !t.startsWith(LINK_PREFIX)), createdAt: new Date().toISOString() };
}
