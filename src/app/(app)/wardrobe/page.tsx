"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Heart, Plus, Search, Shirt, Sparkles, WashingMachine } from "lucide-react";
import { toast } from "sonner";
import { useMemo, useState } from "react";
import { ItemCard } from "@/components/garment/item-card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Chip, EmptyState, Skeleton } from "@/components/ui/misc";
import { CATEGORY_GROUPS, categoriesForGroup } from "@/lib/constants/categories";
import { colorName } from "@/lib/engine/color";
import { useItems, useSaveItem } from "@/lib/hooks/queries";
import { isInLaundry, visibleTags, withLaundry } from "@/lib/items/status";
import { useUi } from "@/lib/store/ui";
import type { CategoryGroup } from "@/lib/types";

type Sort = "recent" | "most" | "least" | "price" | "name";

export default function WardrobePage() {
  const { data: items = [], isLoading } = useItems();
  const openAdd = useUi((s) => s.openAddItem);
  const [group, setGroup] = useState<CategoryGroup | "all">("all");
  const [category, setCategory] = useState<string>("all");
  const [q, setQ] = useState("");
  const [favOnly, setFavOnly] = useState(false);
  const [washOnly, setWashOnly] = useState(false);
  const save = useSaveItem();
  const inWash = useMemo(() => items.filter(isInLaundry), [items]);
  const [sort, setSort] = useState<Sort>("recent");

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of items) m.set(i.group, (m.get(i.group) ?? 0) + 1);
    return m;
  }, [items]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = items.filter((i) => {
      if (group !== "all" && i.group !== group) return false;
      if (category !== "all" && i.category !== category) return false;
      if (favOnly && !i.favorite) return false;
      if (washOnly && !isInLaundry(i)) return false;
      if (!term) return true;
      return [i.name, i.brand ?? "", i.category, colorName(i.primaryColor), ...visibleTags(i.tags), ...i.styles].join(" ").toLowerCase().includes(term);
    });
    const sorters: Record<Sort, (a: (typeof list)[0], b: (typeof list)[0]) => number> = {
      recent: (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
      most: (a, b) => b.wearCount - a.wearCount,
      least: (a, b) => a.wearCount - b.wearCount,
      price: (a, b) => (b.price ?? 0) - (a.price ?? 0),
      name: (a, b) => a.name.localeCompare(b.name),
    };
    return [...list].sort(sorters[sort]);
  }, [items, group, category, q, favOnly, washOnly, sort]);

  const subcats = group === "all" ? [] : categoriesForGroup(group).filter((c) => items.some((i) => i.category === c.slug));

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Digital wardrobe</p>
          <h1 className="mt-1 text-5xl font-semibold">Wardrobe</h1>
          <p className="mt-1 text-ink-muted">{items.length} pieces, catalogued with care.</p>
        </div>
        <Button onClick={openAdd}><Plus /> Add piece</Button>
      </header>

      <div className="glass sticky top-[4.5rem] z-30 mt-6 rounded-4xl p-3 lg:top-24">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search wardrobe</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name, brand, color, tag…"
              className="h-11 w-full rounded-full border border-ink/10 bg-white/80 pl-11 pr-4 text-sm outline-none focus:border-emerald focus:ring-4 focus:ring-aqua/40"
            />
          </label>
          <div className="flex gap-2">
            <Chip active={favOnly} onClick={() => setFavOnly((v) => !v)} className="h-11">
              <Heart className="size-3.5" /> Favorites
            </Chip>
            {inWash.length > 0 && (
              <Chip active={washOnly} onClick={() => setWashOnly((v) => !v)} className="h-11">
                <WashingMachine className="size-3.5" /> In the wash · {inWash.length}
              </Chip>
            )}
            <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-11 w-40 rounded-full text-sm">
              <option value="recent">Newest</option>
              <option value="most">Most worn</option>
              <option value="least">Least worn</option>
              <option value="price">Highest value</option>
              <option value="name">A–Z</option>
            </Select>
          </div>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-none">
          <Chip active={group === "all"} onClick={() => { setGroup("all"); setCategory("all"); }}>All · {items.length}</Chip>
          {CATEGORY_GROUPS.filter((g) => counts.get(g.key)).map((g) => (
            <Chip key={g.key} active={group === g.key} onClick={() => { setGroup(g.key); setCategory("all"); }}>
              {g.label} · {counts.get(g.key)}
            </Chip>
          ))}
        </div>
        <AnimatePresence>
          {subcats.length > 1 && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-2 flex gap-2 overflow-x-auto scrollbar-none">
                <Chip active={category === "all"} onClick={() => setCategory("all")} className="h-8">All</Chip>
                {subcats.map((c) => (
                  <Chip key={c.slug} active={category === c.slug} onClick={() => setCategory(c.slug)} className="h-8">{c.label}</Chip>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {washOnly && inWash.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-ice/70 px-4 py-3">
          <p className="text-sm text-ink-soft"><WashingMachine className="mr-1.5 inline size-4" />These pieces are left out of every suggestion until they're clean.</p>
          <Button size="sm" variant="outline" loading={save.isPending} onClick={async () => { for (const i of inWash) await save.mutateAsync(withLaundry(i, false)); setWashOnly(false); toast.success("Laundry done", { description: "Everything is back in rotation." }); }}>
            <Sparkles /> All clean
          </Button>
        </div>
      )}

      <section className="mt-6" aria-live="polite">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="aspect-[4/5] rounded-[1.6rem]" />)}
          </div>
        ) : !items.length ? (
          <EmptyState icon={<Shirt className="size-7" />} title="Begin your collection" body="Photograph a piece or drop an image — RR AI detects its colors, pattern and category." action={<Button onClick={openAdd}><Plus /> Add first piece</Button>} />
        ) : !filtered.length ? (
          <EmptyState title="No matches" body="Try a different search or filter." />
        ) : (
          <motion.div layout className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
            <AnimatePresence mode="popLayout">
              {filtered.map((i, idx) => <ItemCard key={i.id} item={i} index={idx} href={`/wardrobe/${i.id}`} />)}
            </AnimatePresence>
          </motion.div>
        )}
      </section>
    </div>
  );
}
