"use client";

import { toast } from "sonner";
import { getRepo } from "@/lib/data/repo";
import type { ClothingItem, Outfit } from "@/lib/types";

export async function shareOutfit(outfit: Outfit, items: ClothingItem[]) {
  const repo = await getRepo();
  const token = await repo.shareOutfit(outfit, items);
  const url = `${window.location.origin}/share/${token}`;
  const data = { title: `${outfit.name} · RR Closet`, text: `My look “${outfit.name}” — styled with RR Closet`, url };
  try {
    if (navigator.share && navigator.canShare?.(data)) {
      await navigator.share(data);
      return;
    }
  } catch {
    // user cancelled — fall through to copy
  }
  await navigator.clipboard.writeText(url);
  toast.success("Share link copied", { description: "Anyone with the link can view this look." });
}
