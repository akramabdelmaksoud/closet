"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { DndContext, DragOverlay, PointerSensor, TouchSensor, KeyboardSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarPlus, Check, Heart, Search, Share2, Sparkles, Trash2, X } from "lucide-react";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { LuxuryLoader } from "@/components/fx/effects";
import { ItemVisual } from "@/components/garment/item-visual";
import { ScoreBreakdownBars, ScoreRing } from "@/components/outfit/outfit-visuals";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Chip } from "@/components/ui/misc";
import { CATEGORY_GROUPS, SLOT_LABELS } from "@/lib/constants/categories";
import { OCCASIONS, STYLE_TYPES } from "@/lib/constants/styles";
import { generateOutfits, itemSlot, outfitTitle, scoreOutfit } from "@/lib/engine/recommend";
import { useItems, useOutfits, useProfile, useSaveOutfit, useSaveSchedule, useSettings, useWeather } from "@/lib/hooks/queries";
import { shareOutfit } from "@/lib/share";
import type { CategoryGroup, ClothingItem, Occasion, Outfit, Slot, StyleType } from "@/lib/types";
import { cn, todayISO, uid } from "@/lib/utils";

const MULTI_SLOTS: Slot[] = ["jewelry", "other"];
const CANVAS_SLOTS: Slot[] = ["hijab", "outer", "top", "dress", "bottom", "shoes", "bag", "jewelry", "watch", "belt", "scarf", "eyewear", "fragrance"];

export default function BuilderPage() {
  return (
    <Suspense fallback={<div className="grid min-h-[50dvh] place-items-center"><LuxuryLoader /></div>}>
      <Builder />
    </Suspense>
  );
}

function Builder() {
  const params = useSearchParams();
  const router = useRouter();
  const { data: items = [], isLoading } = useItems();
  const { data: outfits = [], isFetched: outfitsLoaded } = useOutfits();
  const { data: profile } = useProfile();
  const { data: weather } = useWeather();
  const { data: settings } = useSettings();
  const saveOutfit = useSaveOutfit();
  const saveSchedule = useSaveSchedule();

  const [selected, setSelected] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [occasion, setOccasion] = useState<Occasion>((params.get("occasion") as Occasion) || "everyday");
  const [style, setStyle] = useState<StyleType | "">("");
  const [favorite, setFavorite] = useState(false);
  const [editing, setEditing] = useState<Outfit | null>(null);
  const [group, setGroup] = useState<CategoryGroup | "all">("all");
  const [q, setQ] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [scheduleDate, setScheduleDate] = useState(todayISO(new Date(Date.now() + 86_400_000)));
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (initialized || isLoading || !outfitsLoaded) return;
    const id = params.get("id");
    const existing = id ? outfits.find((o) => o.id === id) : null;
    if (existing) {
      setEditing(existing);
      setSelected(existing.itemIds.filter((x) => items.some((i) => i.id === x)));
      setName(existing.name);
      setOccasion(existing.occasion ?? "everyday");
      setStyle(existing.style ?? "");
      setFavorite(existing.favorite);
    } else {
      const pre = params.get("items")?.split(",").filter((x) => items.some((i) => i.id === x)) ?? [];
      setSelected(pre);
    }
    setInitialized(true);
  }, [initialized, isLoading, outfitsLoaded, params, outfits, items]);

  const chosen = useMemo(() => selected.map((id) => items.find((i) => i.id === id)).filter((x): x is ClothingItem => !!x), [selected, items]);
  const result = useMemo(
    () => scoreOutfit(chosen, { occasion, style: style || null, preferredStyles: profile?.preferredStyles, modest: !!profile?.wearsHijab, weather, hemisphere: settings?.hemisphere }),
    [chosen, occasion, style, profile?.preferredStyles, profile?.wearsHijab, weather, settings?.hemisphere],
  );

  const add = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const slot = itemSlot(item);
    setSelected((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      let next = cur;
      if (!MULTI_SLOTS.includes(slot)) next = next.filter((x) => itemSlot(items.find((i) => i.id === x)!) !== slot);
      if (slot === "dress") next = next.filter((x) => !["top", "bottom"].includes(itemSlot(items.find((i) => i.id === x)!)));
      if (slot === "top" || slot === "bottom") next = next.filter((x) => itemSlot(items.find((i) => i.id === x)!) !== "dress");
      return [...next, id];
    });
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 160, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const onDragEnd = (e: DragEndEvent) => {
    setDragId(null);
    const id = String(e.active.id);
    if (e.over?.id === "canvas" && !selected.includes(id)) add(id);
    if (e.over?.id === "palette" && selected.includes(id)) setSelected((s) => s.filter((x) => x !== id));
  };

  const autoComplete = () => {
    const anchor = chosen[0];
    const [best] = generateOutfits(items, { occasion, style: style || null, preferredStyles: profile?.preferredStyles, modest: !!profile?.wearsHijab, weather, anchorId: anchor?.id ?? null, hemisphere: settings?.hemisphere }, { count: 1 });
    if (best) {
      setSelected(best.itemIds);
      toast.success("RR AI completed your look", { description: `${best.score}/100 match` });
    }
  };

  const persist = async (): Promise<Outfit | null> => {
    if (!chosen.length) {
      toast.error("Add at least one piece");
      return null;
    }
    const now = new Date().toISOString();
    const outfit: Outfit = {
      id: editing?.id ?? uid(),
      name: name.trim() || outfitTitle(occasion, chosen),
      itemIds: selected,
      occasion,
      style: style || null,
      score: result.score,
      favorite,
      notes: editing?.notes ?? null,
      shareToken: editing?.shareToken ?? null,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    };
    await saveOutfit.mutateAsync(outfit);
    setEditing(outfit);
    setName(outfit.name);
    return outfit;
  };

  const palette = items.filter((i) => {
    if (group !== "all" && i.group !== group) return false;
    if (q && !`${i.name} ${i.brand ?? ""} ${i.category}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });
  const dragItem = dragId ? items.find((i) => i.id === dragId) : null;

  if (isLoading) return <div className="grid min-h-[50dvh] place-items-center"><LuxuryLoader /></div>;

  return (
    <DndContext sensors={sensors} onDragStart={(e) => setDragId(String(e.active.id))} onDragEnd={onDragEnd} onDragCancel={() => setDragId(null)}>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Outfit builder</p>
          <h1 className="mt-1 text-5xl font-semibold">{editing ? "Edit look" : "Compose a look"}</h1>
          <p className="mt-1 text-ink-muted">Drag pieces onto the canvas — or tap to add. The match score updates live.</p>
        </div>
        <Button variant="outline" onClick={autoComplete}><Sparkles /> Complete with AI</Button>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        {/* Palette */}
        <Palette>
          <div className="flex gap-2">
            <label className="relative flex-1">
              <span className="sr-only">Search pieces</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pieces" className="h-10 w-full rounded-full border border-ink/10 bg-white/80 pl-10 pr-3 text-sm outline-none focus:border-emerald" />
            </label>
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-none">
            <Chip active={group === "all"} onClick={() => setGroup("all")} className="h-8">All</Chip>
            {CATEGORY_GROUPS.filter((g) => items.some((i) => i.group === g.key)).map((g) => (
              <Chip key={g.key} active={group === g.key} onClick={() => setGroup(g.key)} className="h-8">{g.label}</Chip>
            ))}
          </div>
          <div className="mt-4 grid max-h-[62dvh] grid-cols-3 gap-3 overflow-y-auto pr-1 sm:grid-cols-4">
            {palette.map((i) => <DraggableItem key={i.id} item={i} active={selected.includes(i.id)} onTap={() => add(i.id)} />)}
          </div>
        </Palette>

        {/* Canvas */}
        <div className="space-y-4">
          <Canvas active={!!dragId}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">Live compatibility</p>
                <p className="mt-1 font-display text-2xl font-semibold">{chosen.length ? `${chosen.length} piece${chosen.length > 1 ? "s" : ""}` : "Drop pieces here"}</p>
              </div>
              <ScoreRing score={result.score} />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
              <AnimatePresence>
                {CANVAS_SLOTS.flatMap((slot) => chosen.filter((c) => itemSlot(c) === slot)).concat(chosen.filter((c) => !CANVAS_SLOTS.includes(itemSlot(c)))).map((item) => (
                  <motion.div key={item.id} layout initial={{ opacity: 0, scale: 0.6, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 0.6 }} className="group relative">
                    <ItemVisual item={item} className="aspect-[4/5] rounded-2xl shadow-pearl" />
                    <span className="absolute left-1.5 top-1.5 rounded-full bg-white/85 px-2 py-0.5 text-[0.6rem] font-semibold text-ink-soft">{SLOT_LABELS[itemSlot(item)]}</span>
                    <button type="button" onClick={() => add(item.id)} className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-white/90 shadow" aria-label={`Remove ${item.name}`}>
                      <X className="size-3" />
                    </button>
                    <p className="mt-1 truncate text-[0.65rem] font-semibold text-ink-soft">{item.name}</p>
                  </motion.div>
                ))}
              </AnimatePresence>
              {!chosen.length && (
                <div className="col-span-full grid h-48 place-items-center rounded-3xl border-2 border-dashed border-emerald/30 text-sm text-ink-muted">
                  Drag or tap pieces to begin
                </div>
              )}
            </div>
            {chosen.length > 0 && (
              <div className="mt-5 space-y-4">
                <ul className="space-y-1">
                  {result.reasons.slice(0, 4).map((r) => (
                    <li key={r} className="flex gap-2 text-sm text-ink-soft"><Check className="mt-0.5 size-4 shrink-0 text-emerald-deep" /> {r}</li>
                  ))}
                </ul>
                {result.missing.length > 0 && <p className="text-xs text-royal-deep">Suggestions: {result.missing.join(" · ")}</p>}
                <ScoreBreakdownBars breakdown={result.breakdown} />
              </div>
            )}
          </Canvas>

          <div className="glass rounded-4xl p-5">
            <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr_1fr]">
              <Input aria-label="Look name" value={name} onChange={(e) => setName(e.target.value)} placeholder={chosen.length ? outfitTitle(occasion, chosen) : "Name your look"} />
              <Select aria-label="Occasion" value={occasion} onChange={(e) => setOccasion(e.target.value as Occasion)}>
                {OCCASIONS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
              </Select>
              <Select aria-label="Style" value={style} onChange={(e) => setStyle(e.target.value as StyleType | "")}>
                <option value="">My style</option>
                {STYLE_TYPES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </Select>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                loading={saveOutfit.isPending}
                onClick={async () => {
                  const o = await persist();
                  if (o) {
                    toast.success(editing ? "Look updated" : "Look saved", { description: o.name });
                    if (!params.get("id")) router.replace(`/outfits/builder?id=${o.id}`);
                  }
                }}
              >
                <Check /> {editing ? "Save changes" : "Save look"}
              </Button>
              <Button variant="ghost" onClick={() => setFavorite((v) => !v)} aria-pressed={favorite}>
                <Heart className={cn(favorite && "fill-emerald text-emerald")} /> Favorite
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  const o = await persist();
                  if (o) await shareOutfit(o, items);
                }}
              >
                <Share2 /> Share
              </Button>
              <Button variant="ghost" onClick={() => setSelected([])}><Trash2 /> Clear</Button>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink/5 pt-4">
              <label htmlFor="sched" className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Schedule for</label>
              <input id="sched" type="date" value={scheduleDate} min={todayISO()} onChange={(e) => setScheduleDate(e.target.value)} className="h-10 rounded-full border border-ink/10 bg-white/80 px-4 text-sm" />
              <Button
                size="sm"
                variant="outline"
                loading={saveSchedule.isPending}
                onClick={async () => {
                  const o = await persist();
                  if (!o) return;
                  await saveSchedule.mutateAsync({ id: uid(), outfitId: o.id, date: scheduleDate });
                  toast.success("Scheduled", { description: new Date(`${scheduleDate}T12:00`).toDateString() });
                }}
              >
                <CalendarPlus /> Schedule
              </Button>
            </div>
          </div>
        </div>
      </div>

      <DragOverlay dropAnimation={{ duration: 250, easing: "cubic-bezier(0.22,1,0.36,1)" }}>
        {dragItem && <div className="w-28 rotate-3 scale-105"><ItemVisual item={dragItem} className="aspect-[4/5] rounded-2xl shadow-lift" /></div>}
      </DragOverlay>
    </DndContext>
  );
}

function Palette({ children }: { children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: "palette" });
  return <div ref={setNodeRef} className={cn("glass rounded-4xl p-4 transition", isOver && "ring-2 ring-royal/40")}>{children}</div>;
}

function Canvas({ children, active }: { children: React.ReactNode; active: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: "canvas" });
  return (
    <div ref={setNodeRef} className={cn("glass-strong relative rounded-4xl p-5 transition-all duration-300", active && "ring-2 ring-aqua", isOver && "scale-[1.01] shadow-glow ring-emerald")}>
      {children}
    </div>
  );
}

function DraggableItem({ item, active, onTap }: { item: ClothingItem; active: boolean; onTap: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: item.id });
  return (
    <button ref={setNodeRef} type="button" {...listeners} {...attributes} onClick={onTap} aria-pressed={active} aria-label={`${active ? "Remove" : "Add"} ${item.name}`} className={cn("touch-manipulation text-left transition", isDragging && "opacity-30")}>
      <div className="relative">
        <ItemVisual item={item} className={cn("aspect-[4/5] rounded-2xl transition", active ? "ring-[3px] ring-emerald ring-offset-2" : "hover:-translate-y-0.5 hover:shadow-pearl")} />
        {active && <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-emerald text-white"><Check className="size-3" /></span>}
      </div>
      <p className="mt-1 truncate text-[0.65rem] font-semibold text-ink-soft">{item.name}</p>
    </button>
  );
}
