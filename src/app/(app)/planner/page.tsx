"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { OutfitCollage } from "@/components/outfit/outfit-visuals";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/field";
import { OCCASIONS } from "@/lib/constants/styles";
import { generateOutfits } from "@/lib/engine/recommend";
import { useDeleteSchedule, useItems, useOutfits, useProfile, useSaveOutfit, useSaveSchedule, useSchedules, useSettings } from "@/lib/hooks/queries";
import type { ClothingItem, Occasion } from "@/lib/types";
import { cn, todayISO, uiLocale, uid } from "@/lib/utils";
import { personalContext } from "@/lib/profile/traits";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function PlannerPage() {
  const { data: schedules = [] } = useSchedules();
  const { data: outfits = [] } = useOutfits();
  const { data: items = [] } = useItems();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [day, setDay] = useState<string | null>(null);
  // Month name in the app language — set after mount so it matches the server-rendered page first.
  const [locale, setLocale] = useState<string | undefined>(undefined);
  useEffect(() => setLocale(uiLocale()), []);
  const today = todayISO();

  const cells = useMemo(() => {
    const first = new Date(cursor);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first);
    start.setDate(first.getDate() - offset);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  const byDate = useMemo(() => new Map(schedules.map((s) => [s.date, s])), [schedules]);
  const piecesFor = (outfitId: string): ClothingItem[] => {
    const o = outfits.find((x) => x.id === outfitId);
    return o ? o.itemIds.map((id) => items.find((i) => i.id === id)).filter((x): x is ClothingItem => !!x) : [];
  };

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Outfit planner</p>
          <h1 className="mt-1 text-5xl font-semibold">{cursor.toLocaleDateString(locale, { month: "long", year: "numeric" })}</h1>
          <p className="mt-1 text-ink-muted">Schedule looks ahead — mornings become effortless.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}><ChevronLeft /></Button>
          <Button variant="outline" onClick={() => { const d = new Date(); setCursor(new Date(d.getFullYear(), d.getMonth(), 1)); }}>Today</Button>
          <Button variant="outline" size="icon" aria-label="Next month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}><ChevronRight /></Button>
        </div>
      </header>

      <motion.div key={cursor.toISOString()} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass mt-6 rounded-4xl p-3 sm:p-5">
        <div className="grid grid-cols-7 gap-1.5 sm:gap-3">
          {WEEKDAYS.map((w) => <div key={w} className="pb-1 text-center text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">{w}</div>)}
          {cells.map((d) => {
            const iso = todayISO(d);
            const s = byDate.get(iso);
            const inMonth = d.getMonth() === cursor.getMonth();
            const pieces = s ? piecesFor(s.outfitId) : [];
            return (
              <button
                key={iso}
                type="button"
                onClick={() => setDay(iso)}
                aria-label={`${d.toDateString()}${s ? ", look scheduled" : ""}`}
                className={cn(
                  "group relative flex aspect-[3/4] flex-col overflow-hidden rounded-2xl border p-1 text-left transition hover:-translate-y-0.5 hover:shadow-pearl sm:aspect-[4/5] sm:p-1.5",
                  inMonth ? "border-white/80 bg-white/60" : "border-transparent bg-white/20 opacity-50",
                  iso === today && "ring-2 ring-emerald",
                )}
              >
                <span className={cn("text-xs font-semibold", iso === today ? "text-emerald-deep" : "text-ink-soft")}>{d.getDate()}</span>
                {s && pieces.length > 0 && (
                  <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-auto">
                    <OutfitCollage items={pieces} className="gap-0.5 rounded-xl p-0.5" />
                  </motion.div>
                )}
              </button>
            );
          })}
        </div>
      </motion.div>

      <DayDialog date={day} onClose={() => setDay(null)} />
      {!outfits.length && (
        <p className="mt-4 text-sm text-ink-muted">Tip: save a few looks in the <Link href="/outfits/builder" className="font-semibold text-emerald-deep underline">builder</Link> — or let the AI generate one for any day.</p>
      )}
    </div>
  );
}

function DayDialog({ date, onClose }: { date: string | null; onClose: () => void }) {
  const { data: schedules = [] } = useSchedules();
  const { data: outfits = [] } = useOutfits();
  const { data: items = [] } = useItems();
  const { data: profile } = useProfile();
  const { data: settings } = useSettings();
  const saveSchedule = useSaveSchedule();
  const delSchedule = useDeleteSchedule();
  const saveOutfit = useSaveOutfit();
  const [occasion, setOccasion] = useState<Occasion>("work");
  const [note, setNote] = useState("");
  const current = date ? schedules.find((s) => s.date === date) : undefined;

  const assign = async (outfitId: string) => {
    if (!date) return;
    await saveSchedule.mutateAsync({ id: current?.id ?? uid(), outfitId, date, note: note || current?.note || null });
    toast.success("Look scheduled");
    onClose();
  };

  const generate = async () => {
    if (!date) return;
    const d = new Date(`${date}T12:00`);
    const [best] = generateOutfits(items, { occasion, ...personalContext(profile), date: d, hemisphere: settings?.hemisphere }, { count: 1, variety: 0.5 });
    if (!best) return toast.error("Add more pieces to generate a look");
    const now = new Date().toISOString();
    const id = uid();
    await saveOutfit.mutateAsync({ id, name: best.title, itemIds: best.itemIds, occasion, style: null, score: best.score, favorite: false, createdAt: now, updatedAt: now });
    await assign(id);
  };

  return (
    <Dialog open={!!date} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={date ? new Date(`${date}T12:00`).toLocaleDateString(uiLocale(), { weekday: "long", month: "long", day: "numeric" }) : ""} description="Choose a saved look or let RR AI compose one.">
        <div className="space-y-5">
          <Input aria-label="Note" placeholder="Note — e.g. Client lunch" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex flex-wrap items-center gap-2 rounded-3xl bg-ice-soft p-3">
            <Select aria-label="Occasion" value={occasion} onChange={(e) => setOccasion(e.target.value as Occasion)} className="w-44">
              {OCCASIONS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
            </Select>
            <Button onClick={generate} loading={saveOutfit.isPending}><Sparkles /> Generate for this day</Button>
          </div>
          {current && (
            <Button variant="ghost" className="text-[#B42335]" onClick={() => delSchedule.mutate(current.id, { onSuccess: onClose })}><Trash2 /> Remove scheduled look</Button>
          )}
          <div className="grid max-h-[45dvh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
            {outfits.map((o) => (
              <button key={o.id} type="button" onClick={() => assign(o.id)} className={cn("rounded-3xl bg-white/70 p-2 text-left transition hover:-translate-y-0.5 hover:shadow-pearl", current?.outfitId === o.id && "ring-2 ring-emerald")}>
                <OutfitCollage items={o.itemIds.map((id) => items.find((i) => i.id === id)).filter((x): x is ClothingItem => !!x)} className="rounded-2xl" />
                <p className="mt-1.5 truncate px-1 text-sm font-semibold">{o.name}</p>
              </button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
