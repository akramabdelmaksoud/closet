"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, WashingMachine } from "lucide-react";
import { getCategory } from "@/lib/constants/categories";
import { colorName } from "@/lib/engine/color";
import { isHijabFriendly } from "@/lib/engine/modesty";
import { isInLaundry } from "@/lib/items/status";
import { useProfile, useSaveItem } from "@/lib/hooks/queries";
import { personalContext } from "@/lib/profile/traits";
import type { ClothingItem } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";
import { ItemVisual } from "./item-visual";

export function ItemCard({ item, index = 0, href, onSelect, selected, compact }: { item: ClothingItem; index?: number; href?: string; onSelect?: () => void; selected?: boolean; compact?: boolean }) {
  const save = useSaveItem();
  const { data: profile } = useProfile();
  const modest = personalContext(profile).modest;
  const body = (
    <>
      <div className="relative">
        <ItemVisual item={item} className={cn("aspect-[4/5] rounded-[1.6rem] transition-transform duration-700 group-hover:scale-[1.03]")} />
        <div className="pointer-events-none absolute inset-0 rounded-[1.6rem] bg-gradient-to-t from-ink/25 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        {!compact && (
          <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 text-[0.65rem] font-semibold text-ink-soft backdrop-blur">
            <span className="size-2.5 rounded-full ring-1 ring-ink/10" style={{ background: item.primaryColor }} />
            {colorName(item.primaryColor)}
          </span>
        )}
        {!compact && isInLaundry(item) && (
          <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-royal/85 px-2.5 py-1 text-[0.62rem] font-semibold text-white backdrop-blur">
            <WashingMachine className="size-3" /> In the wash
          </span>
        )}
        {!compact && !isInLaundry(item) && modest && !isHijabFriendly(item) && (
          <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-2.5 py-1 text-[0.62rem] font-semibold text-white backdrop-blur" title="This piece fails the hijab check and is never used in suggested looks.">
            Not in looks
          </span>
        )}
        {selected && <span className="absolute inset-0 rounded-[1.6rem] ring-4 ring-emerald ring-offset-2 ring-offset-white" />}
      </div>
      <div className={cn("px-1.5 pt-3", compact && "pt-2")}>
        <p className={cn("truncate font-semibold text-ink", compact ? "text-xs" : "text-sm")}>{item.name}</p>
        {!compact && (
          <p className="mt-0.5 flex items-center justify-between text-xs text-ink-muted">
            <span className="truncate">{item.brand || getCategory(item.category).label}</span>
            <span>{item.wearCount}× worn</span>
          </p>
        )}
      </div>
    </>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: Math.min(index * 0.035, 0.4), type: "spring", stiffness: 240, damping: 26 }}
      className="group relative"
    >
      {href ? (
        <Link href={href} className="block rounded-[1.8rem] focus-visible:outline-offset-4">
          {body}
        </Link>
      ) : (
        <button type="button" onClick={onSelect} className="block w-full rounded-[1.8rem] text-left" aria-pressed={selected}>
          {body}
        </button>
      )}
      {!compact && (
        <button
          type="button"
          onClick={() => save.mutate({ ...item, favorite: !item.favorite })}
          className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/85 shadow-pearl backdrop-blur transition hover:scale-110"
          aria-label={item.favorite ? `Remove ${item.name} from favorites` : `Add ${item.name} to favorites`}
          aria-pressed={item.favorite}
        >
          <Heart className={cn("size-4 transition", item.favorite ? "fill-emerald text-emerald" : "text-ink-soft")} />
        </button>
      )}
      {!compact && item.price != null && (
        <span className="pointer-events-none absolute right-3 top-14 rounded-full bg-ink/80 px-2 py-0.5 text-[0.65rem] font-semibold text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
          {formatCurrency(item.price)}
        </span>
      )}
    </motion.div>
  );
}
