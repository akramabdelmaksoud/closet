"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { ItemVisual } from "@/components/garment/item-visual";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { getCategory } from "@/lib/constants/categories";
import { useItems } from "@/lib/hooks/queries";
import type { ClothingItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { key: "hanging", label: "Hanging Clothes", blurb: "Tops, layers, dresses & bottoms on the rail." },
  { key: "shoes", label: "Shoe Shelves", blurb: "Every pair, lit like a boutique." },
  { key: "bags", label: "Bag Shelves", blurb: "Your handbag gallery." },
  { key: "hijabs", label: "Hijab Drawer", blurb: "Your hijabs, folded by shade." },
  { key: "jewelry", label: "Jewelry Drawers", blurb: "Open a drawer to reveal its treasures." },
  { key: "accessories", label: "Accessories", blurb: "Watches, belts, scarves, eyewear & scent." },
] as const;
type SectionKey = (typeof SECTIONS)[number]["key"];

function sectionOf(i: ClothingItem): SectionKey | null {
  const slot = getCategory(i.category).slot;
  if (["top", "outer", "dress", "bottom"].includes(slot)) return "hanging";
  if (slot === "shoes") return "shoes";
  if (slot === "bag") return "bags";
  if (slot === "jewelry") return "jewelry";
  if (slot === "hijab") return "hijabs";
  if (["watch", "belt", "scarf", "eyewear", "fragrance"].includes(slot)) return "accessories";
  return null;
}

export default function ClosetPage() {
  const { data: items = [], isLoading } = useItems();
  const [section, setSection] = useState<SectionKey>("hanging");
  const list = items.filter((i) => sectionOf(i) === section);
  const idx = SECTIONS.findIndex((s) => s.key === section);
  const [dir, setDir] = useState(1);

  const go = (k: SectionKey) => {
    setDir(SECTIONS.findIndex((s) => s.key === k) > idx ? 1 : -1);
    setSection(k);
  };

  return (
    <div>
      <header>
        <p className="eyebrow">Virtual closet</p>
        <h1 className="mt-1 text-5xl font-semibold">Your dressing room</h1>
        <p className="mt-1 text-ink-muted">Walk through your wardrobe the way it lives — section by section.</p>
      </header>

      <div className="mt-6 flex gap-2 overflow-x-auto pb-1 scrollbar-none" role="tablist" aria-label="Closet sections">
        {SECTIONS.map((s) => (
          <button
            key={s.key}
            role="tab"
            aria-selected={section === s.key}
            onClick={() => go(s.key)}
            className={cn("relative shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors", section === s.key ? "text-white" : "text-ink-soft hover:text-ink")}
          >
            {section === s.key && <motion.span layoutId="closet-tab" className="absolute inset-0 -z-10 rounded-full bg-ink shadow-lift" />}
            {s.label}
            <span className="ml-1.5 opacity-60">{items.filter((i) => sectionOf(i) === s.key).length}</span>
          </button>
        ))}
      </div>

      <div className="relative mt-6 overflow-hidden">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.section
            key={section}
            custom={dir}
            initial={{ opacity: 0, x: dir * 80, rotateY: dir * 8 }}
            animate={{ opacity: 1, x: 0, rotateY: 0 }}
            exit={{ opacity: 0, x: dir * -80, rotateY: dir * -8 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformPerspective: 1200 }}
            role="tabpanel"
            aria-label={SECTIONS[idx].label}
          >
            <p className="mb-4 font-display text-xl italic text-ink-soft">{SECTIONS[idx].blurb}</p>
            {isLoading ? (
              <Skeleton className="h-[420px] rounded-4xl" />
            ) : !list.length ? (
              <EmptyState title="This section is empty" body="Add pieces to your wardrobe and they'll appear here automatically." />
            ) : section === "hanging" ? (
              <HangingRail items={list} />
            ) : section === "jewelry" || section === "hijabs" ? (
              <Drawers items={list} />
            ) : (
              <Shelves items={list} perShelf={section === "shoes" ? 5 : 4} />
            )}
          </motion.section>
        </AnimatePresence>
      </div>
    </div>
  );
}

function HangingRail({ items }: { items: ClothingItem[] }) {
  const order = ["outer", "dress", "top", "bottom"];
  const sorted = [...items].sort((a, b) => order.indexOf(getCategory(a.category).slot) - order.indexOf(getCategory(b.category).slot));
  return (
    <div className="glass relative overflow-hidden rounded-4xl px-4 pb-8 pt-10">
      <div className="absolute inset-x-6 top-8 h-2 rounded-full bg-gradient-to-r from-silver via-white to-silver shadow-[0_3px_8px_rgba(14,42,47,0.25)]" aria-hidden />
      <div className="flex gap-4 overflow-x-auto px-4 pb-4 pt-1 scrollbar-none">
        {sorted.map((item, i) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: -30, rotate: -6 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ delay: i * 0.04, type: "spring", stiffness: 160, damping: 12 }}
            whileHover={{ rotate: [0, -3, 3, -1.5, 0], transition: { duration: 0.9 } }}
            style={{ transformOrigin: "50% 0%" }}
            className="w-36 shrink-0 sm:w-44"
          >
            <Link href={`/wardrobe/${item.id}`} className="block">
              <svg viewBox="0 0 60 26" className="mx-auto -mb-1 h-7 w-16 text-silver-deep" aria-hidden>
                <path d="M30 2 C26 2 26 8 30 9 L30 12 L4 24 L56 24 L30 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
              <ItemVisual item={item} className={cn("rounded-3xl shadow-lift", getCategory(item.category).slot === "dress" || item.category === "coats" ? "aspect-[3/5]" : "aspect-[4/5]")} />
              <p className="mt-2 truncate text-center text-xs font-semibold text-ink-soft">{item.name}</p>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Shelves({ items, perShelf }: { items: ClothingItem[]; perShelf: number }) {
  const rows: ClothingItem[][] = [];
  for (let i = 0; i < items.length; i += perShelf) rows.push(items.slice(i, i + perShelf));
  return (
    <div className="glass space-y-8 rounded-4xl p-5 sm:p-8">
      {rows.map((row, r) => (
        <div key={r} className="relative">
          <div className="grid items-end gap-4" style={{ gridTemplateColumns: `repeat(${perShelf}, minmax(0, 1fr))` }}>
            {row.map((item, i) => (
              <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: r * 0.12 + i * 0.05 }} whileHover={{ y: -8 }}>
                <Link href={`/wardrobe/${item.id}`} className="block">
                  <ItemVisual item={item} className="aspect-square rounded-2xl bg-transparent" />
                  <p className="mt-1 truncate text-center text-[0.7rem] font-semibold text-ink-soft">{item.name}</p>
                </Link>
              </motion.div>
            ))}
          </div>
          <div className="mt-2 h-3 rounded-full bg-gradient-to-b from-white to-silver-soft shadow-[0_10px_18px_-8px_rgba(14,42,47,0.35)]" aria-hidden />
          <div className="mx-auto h-6 w-[96%] bg-gradient-to-b from-aqua/25 to-transparent blur-md" aria-hidden />
        </div>
      ))}
    </div>
  );
}

function Drawers({ items }: { items: ClothingItem[] }) {
  const groups = new Map<string, ClothingItem[]>();
  for (const i of items) {
    const label = getCategory(i.category).label;
    groups.set(label, [...(groups.get(label) ?? []), i]);
  }
  const [open, setOpen] = useState<string | null>(Array.from(groups.keys())[0] ?? null);
  return (
    <div className="glass space-y-3 rounded-4xl p-4 sm:p-6">
      {Array.from(groups.entries()).map(([label, list]) => {
        const isOpen = open === label;
        return (
          <div key={label} className="overflow-hidden rounded-3xl bg-gradient-to-b from-white to-pearl-warm shadow-pearl ring-1 ring-ink/5">
            <button type="button" onClick={() => setOpen(isOpen ? null : label)} aria-expanded={isOpen} className="flex w-full items-center justify-between px-5 py-4">
              <span className="font-display text-2xl font-semibold">{label}</span>
              <span className="flex items-center gap-3 text-xs font-semibold text-ink-muted">
                {list.length} piece{list.length > 1 ? "s" : ""}
                <span className="h-1.5 w-14 rounded-full bg-gradient-to-r from-silver to-[#C9A54A]" aria-hidden />
              </span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                  <div className="grid grid-cols-3 gap-3 bg-[radial-gradient(circle_at_center,rgba(223,248,255,0.9),rgba(255,255,255,0.4))] p-4 shadow-[inset_0_10px_18px_-10px_rgba(14,42,47,0.25)] sm:grid-cols-5">
                    {list.map((item, i) => (
                      <motion.div key={item.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 + i * 0.05 }}>
                        <Link href={`/wardrobe/${item.id}`} className="block rounded-2xl bg-white/80 p-2 shadow-pearl transition hover:-translate-y-1">
                          <ItemVisual item={item} className="aspect-square rounded-xl" />
                          <p className="mt-1 truncate text-center text-[0.65rem] font-semibold text-ink-soft">{item.name}</p>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
