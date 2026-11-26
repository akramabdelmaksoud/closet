"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarPlus, Heart, LayoutGrid, Pencil, PersonStanding, Plus, Share2, Shirt, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { OutfitCollage, ScoreRing } from "@/components/outfit/outfit-visuals";
import { Button } from "@/components/ui/button";
import { Chip, EmptyState, Skeleton } from "@/components/ui/misc";
import { OCCASIONS, OCCASION_LABEL } from "@/lib/constants/styles";
import { useDeleteOutfit, useItems, useLogWear, useOutfits, useSaveOutfit, useSaveSchedule } from "@/lib/hooks/queries";
import { shareOutfit } from "@/lib/share";
import type { ClothingItem, Occasion, Outfit } from "@/lib/types";
import { cn, todayISO, uid } from "@/lib/utils";

export default function OutfitsPage() {
  const { data: outfits = [], isLoading } = useOutfits();
  const { data: items = [] } = useItems();
  const [filter, setFilter] = useState<Occasion | "all" | "fav">("all");

  const list = useMemo(
    () =>
      [...outfits]
        .filter((o) => (filter === "all" ? true : filter === "fav" ? o.favorite : o.occasion === filter))
        .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)),
    [outfits, filter],
  );

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Lookbook</p>
          <h1 className="mt-1 text-5xl font-semibold">Saved looks</h1>
          <p className="mt-1 text-ink-muted">{outfits.length} outfits composed, scored and ready to wear.</p>
        </div>
        <Button asChild><Link href="/outfits/builder"><Plus /> New look</Link></Button>
      </header>

      <div className="mt-6 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        <Chip active={filter === "all"} onClick={() => setFilter("all")}>All</Chip>
        <Chip active={filter === "fav"} onClick={() => setFilter("fav")}><Heart className="size-3.5" /> Favorites</Chip>
        {OCCASIONS.map((o) => <Chip key={o.key} active={filter === o.key} onClick={() => setFilter(o.key)}>{o.label}</Chip>)}
      </div>

      <div className="mt-6">
        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-[420px] rounded-4xl" />)}</div>
        ) : !outfits.length ? (
          <EmptyState icon={<LayoutGrid className="size-7" />} title="No looks yet" body="Build one by hand or let the AI stylist compose a look, then save it here." action={<Button asChild><Link href="/stylist">Ask the stylist</Link></Button>} />
        ) : (
          <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {list.map((o, i) => <OutfitTile key={o.id} outfit={o} items={items} index={i} />)}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function OutfitTile({ outfit, items, index }: { outfit: Outfit; items: ClothingItem[]; index: number }) {
  const save = useSaveOutfit();
  const del = useDeleteOutfit();
  const wear = useLogWear();
  const schedule = useSaveSchedule();
  const [scheduling, setScheduling] = useState(false);
  const [date, setDate] = useState(todayISO(new Date(Date.now() + 86_400_000)));
  const pieces = outfit.itemIds.map((id) => items.find((i) => i.id === id)).filter((x): x is ClothingItem => !!x);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ delay: Math.min(index * 0.05, 0.4) }}
      className="glass group rounded-4xl p-3"
    >
      <Link href={`/outfits/builder?id=${outfit.id}`} className="block">
        <OutfitCollage items={pieces} className="transition-transform duration-700 group-hover:scale-[1.015]" />
      </Link>
      <div className="flex items-start justify-between gap-3 px-2 pt-4">
        <div className="min-w-0">
          <p className="eyebrow">{outfit.occasion ? OCCASION_LABEL[outfit.occasion] : "Look"}</p>
          <h2 className="truncate font-display text-2xl font-semibold">{outfit.name}</h2>
          <p className="text-xs text-ink-muted">{pieces.length} pieces</p>
        </div>
        {outfit.score != null && <ScoreRing score={outfit.score} size={58} stroke={5} />}
      </div>
      <div className="mt-3 flex flex-wrap gap-1 px-1 pb-1">
        <IconBtn label={outfit.favorite ? "Unfavorite" : "Favorite"} onClick={() => save.mutate({ ...outfit, favorite: !outfit.favorite })}>
          <Heart className={cn("size-4", outfit.favorite && "fill-emerald text-emerald")} />
        </IconBtn>
        <IconBtn label="Wear today" onClick={() => wear.mutate(outfit.itemIds, { onSuccess: () => toast.success("Logged as worn today") })}><Shirt className="size-4" /></IconBtn>
        <IconBtn label="Schedule" onClick={() => setScheduling((v) => !v)}><CalendarPlus className="size-4" /></IconBtn>
        <IconBtn label="Share" onClick={() => shareOutfit(outfit, items)}><Share2 className="size-4" /></IconBtn>
        <Link href={`/try-on?items=${outfit.itemIds.join(",")}${outfit.occasion ? `&occasion=${outfit.occasion}` : ""}`} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-white" aria-label="Try on my avatar"><PersonStanding className="size-4" /></Link>
        <Link href={`/outfits/builder?id=${outfit.id}`} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-white" aria-label="Edit"><Pencil className="size-4" /></Link>
        <IconBtn
          label="Delete"
          onClick={() => {
            if (confirm(`Delete “${outfit.name}”?`)) del.mutate(outfit.id, { onSuccess: () => toast.success("Look deleted") });
          }}
        >
          <Trash2 className="size-4" />
        </IconBtn>
      </div>
      <AnimatePresence>
        {scheduling && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="flex items-center gap-2 px-2 pb-2 pt-1">
              <input type="date" aria-label="Schedule date" value={date} min={todayISO()} onChange={(e) => setDate(e.target.value)} className="h-9 flex-1 rounded-full border border-ink/10 bg-white/80 px-3 text-sm" />
              <Button
                size="sm"
                loading={schedule.isPending}
                onClick={() =>
                  schedule.mutate({ id: uid(), outfitId: outfit.id, date }, {
                    onSuccess: () => {
                      toast.success("Scheduled", { description: new Date(`${date}T12:00`).toDateString() });
                      setScheduling(false);
                    },
                  })
                }
              >
                Save
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="grid size-9 place-items-center rounded-full text-ink-soft transition hover:bg-white hover:text-ink">
      {children}
    </button>
  );
}
