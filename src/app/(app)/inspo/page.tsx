"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { FolderPlus, Heart, Plus, Trash2, Wand2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { GarmentArt } from "@/components/garment/garment-art";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Chip, EmptyState } from "@/components/ui/misc";
import { colorName } from "@/lib/engine/color";
import { generateOutfits } from "@/lib/engine/recommend";
import { useBoards, useDeleteBoard, useItems, useSaveBoard, useSavedInspo, useToggleInspo } from "@/lib/hooks/queries";
import { INSPO, INSPO_CATEGORIES, type InspoCategory, type InspoLook } from "@/lib/inspo";
import type { Moodboard } from "@/lib/types";
import { cn, uid } from "@/lib/utils";

type View = "feed" | "saved" | "boards";

export default function InspoPage() {
  const [view, setView] = useState<View>("feed");
  const [cat, setCat] = useState<InspoCategory | "all">("all");
  const { data: saved = [] } = useSavedInspo();
  const { data: boards = [] } = useBoards();
  const [boardFor, setBoardFor] = useState<InspoLook | null>(null);
  const [newBoard, setNewBoard] = useState(false);

  const looks = useMemo(() => {
    const base = view === "saved" ? INSPO.filter((l) => saved.includes(l.id)) : INSPO;
    return cat === "all" ? base : base.filter((l) => l.category === cat);
  }, [view, cat, saved]);

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Fashion inspiration</p>
          <h1 className="mt-1 text-5xl font-semibold">Inspo</h1>
          <p className="mt-1 max-w-xl text-ink-muted">Editorial looks to save, collect into moodboards — and recreate instantly from your own closet.</p>
        </div>
        <div className="inline-flex rounded-full bg-white/70 p-1 shadow-pearl">
          {(["feed", "saved", "boards"] as View[]).map((v) => (
            <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} className={cn("relative rounded-full px-4 py-2 text-sm font-semibold capitalize", view === v ? "text-white" : "text-ink-soft")}>
              {view === v && <motion.span layoutId="inspo-tab" className="absolute inset-0 -z-10 rounded-full bg-ink" />}
              {v === "boards" ? "Moodboards" : v}{v === "saved" && saved.length ? ` · ${saved.length}` : ""}
            </button>
          ))}
        </div>
      </header>

      {view !== "boards" && (
        <div className="mt-6 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <Chip active={cat === "all"} onClick={() => setCat("all")}>All</Chip>
          {INSPO_CATEGORIES.map((c) => <Chip key={c.key} active={cat === c.key} onClick={() => setCat(c.key)}>{c.label}</Chip>)}
        </div>
      )}

      <div className="mt-6">
        {view === "boards" ? (
          <BoardsView boards={boards} onNew={() => setNewBoard(true)} />
        ) : !looks.length ? (
          <EmptyState icon={<Heart className="size-7" />} title="Nothing saved yet" body="Tap the heart on any look to save it here." />
        ) : (
          <div className="masonry columns-2 md:columns-3 xl:columns-4">
            {looks.map((l, i) => <InspoCard key={l.id} look={l} index={i} saved={saved.includes(l.id)} onBoard={() => setBoardFor(l)} />)}
          </div>
        )}
      </div>

      <AddToBoardDialog look={boardFor} boards={boards} onClose={() => setBoardFor(null)} onNew={() => { setNewBoard(true); }} />
      <NewBoardDialog open={newBoard} onClose={() => setNewBoard(false)} seed={boardFor} />
    </div>
  );
}

const HEIGHTS = { short: "aspect-[4/4.2]", medium: "aspect-[4/5]", tall: "aspect-[4/6]" };

function LookArt({ look, className }: { look: InspoLook; className?: string }) {
  const [a, b, c] = look.palette;
  return (
    <div className={cn("relative overflow-hidden", className)} style={{ background: `radial-gradient(120% 90% at 20% 10%, ${b ?? a}55, transparent 60%), radial-gradient(100% 80% at 90% 100%, ${a}44, transparent 60%), linear-gradient(160deg, #FFFFFF, #EEF8F8)` }}>
      <div className="absolute inset-0 grid grid-cols-2 gap-1 p-4">
        {look.pieces.slice(0, 4).map((p, i) => (
          <motion.div key={i} className={cn(look.pieces.length === 3 && i === 0 && "row-span-2")} whileHover={{ scale: 1.05, rotate: i % 2 ? 2 : -2 }}>
            <GarmentArt category={p.category} color={p.color} pattern={p.pattern} backdrop={false} accent={c} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function InspoCard({ look, index, saved, onBoard }: { look: InspoLook; index: number; saved: boolean; onBoard: () => void }) {
  const toggle = useToggleInspo();
  const { data: items = [] } = useItems();
  const router = useRouter();
  const label = INSPO_CATEGORIES.find((c) => c.key === look.category)!;

  const recreate = () => {
    const [best] = generateOutfits(items, { occasion: look.category === "business-chic" ? "work" : look.category === "travel" ? "travel" : "everyday", style: label.style, paletteBias: look.palette }, { count: 1 });
    if (!best) return toast.error("Add more pieces to recreate this look");
    toast.success(`Recreated from your closet · ${best.score}/100`);
    router.push(`/outfits/builder?items=${best.itemIds.join(",")}&occasion=${best.occasion}`);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ delay: (index % 4) * 0.06, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="group glass overflow-hidden rounded-[1.75rem] p-1.5"
    >
      <div className="relative">
        <LookArt look={look} className={cn("rounded-[1.4rem]", HEIGHTS[look.height])} />
        <div className="absolute inset-x-2 bottom-2 flex translate-y-2 gap-1.5 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
          <button type="button" onClick={recreate} className="flex-1 rounded-full bg-ink/85 px-3 py-2 text-[0.7rem] font-semibold text-white backdrop-blur"><Wand2 className="mr-1 inline size-3.5" />Recreate</button>
          <button type="button" onClick={onBoard} className="grid size-9 place-items-center rounded-full bg-white/90 text-ink backdrop-blur" aria-label="Add to moodboard"><FolderPlus className="size-4" /></button>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.8 }}
          onClick={() => toggle.mutate(look.id)}
          className="absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-full bg-white/85 shadow-pearl backdrop-blur"
          aria-label={saved ? `Unsave ${look.title}` : `Save ${look.title}`}
          aria-pressed={saved}
        >
          <Heart className={cn("size-4", saved ? "fill-emerald text-emerald" : "text-ink-soft")} />
        </motion.button>
      </div>
      <div className="px-2.5 pb-2.5 pt-3">
        <p className="text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-emerald-deep">{label.label}</p>
        <h3 className="font-display text-xl font-semibold leading-tight">{look.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">{look.note}</p>
        <div className="mt-2 flex gap-1" aria-label={`Palette: ${look.palette.map(colorName).join(", ")}`}>
          {look.palette.map((c) => <span key={c} className="size-4 rounded-full ring-1 ring-ink/10" style={{ background: c }} title={colorName(c)} />)}
        </div>
      </div>
    </motion.article>
  );
}

function BoardsView({ boards, onNew }: { boards: Moodboard[]; onNew: () => void }) {
  const del = useDeleteBoard();
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <button type="button" onClick={onNew} className="glass grid min-h-[260px] place-items-center rounded-4xl border-2 border-dashed border-emerald/30 text-ink-soft transition hover:border-emerald">
        <span className="flex flex-col items-center gap-2 font-semibold"><Plus className="size-6" /> New moodboard</span>
      </button>
      {boards.map((b, i) => {
        const looks = b.inspoIds.map((id) => INSPO.find((l) => l.id === id)).filter((x): x is InspoLook => !!x);
        return (
          <motion.article key={b.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass rounded-4xl p-3">
            <div className="grid aspect-[4/3] grid-cols-3 grid-rows-2 gap-1.5 overflow-hidden rounded-3xl bg-white/60">
              {looks.slice(0, 4).map((l, j) => <LookArt key={l.id} look={l} className={cn("rounded-2xl", j === 0 ? "col-span-2 row-span-2" : "")} />)}
              {!looks.length && <div className="col-span-3 row-span-2 grid place-items-center text-sm text-ink-muted">Empty board</div>}
            </div>
            <div className="flex items-start justify-between px-2 pt-3">
              <div>
                <h3 className="font-display text-2xl font-semibold">{b.name}</h3>
                <p className="text-xs text-ink-muted">{looks.length} looks{b.description ? ` · ${b.description}` : ""}</p>
              </div>
              <button type="button" onClick={() => confirm(`Delete “${b.name}”?`) && del.mutate(b.id)} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-white" aria-label={`Delete ${b.name}`}><Trash2 className="size-4" /></button>
            </div>
          </motion.article>
        );
      })}
    </div>
  );
}

function AddToBoardDialog({ look, boards, onClose, onNew }: { look: InspoLook | null; boards: Moodboard[]; onClose: () => void; onNew: () => void }) {
  const save = useSaveBoard();
  return (
    <Dialog open={!!look} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title="Add to moodboard" description={look?.title}>
        <div className="space-y-2">
          <AnimatePresence>
            {boards.map((b) => {
              const has = look ? b.inspoIds.includes(look.id) : false;
              return (
                <motion.button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    if (!look) return;
                    save.mutate({ ...b, inspoIds: has ? b.inspoIds.filter((x) => x !== look.id) : [...b.inspoIds, look.id] });
                    toast.success(has ? `Removed from ${b.name}` : `Added to ${b.name}`);
                  }}
                  className={cn("flex w-full items-center justify-between rounded-2xl bg-white/70 px-4 py-3 text-left font-semibold transition hover:bg-white", has && "ring-2 ring-emerald")}
                >
                  {b.name} <span className="text-xs text-ink-muted">{has ? "Added ✓" : `${b.inspoIds.length} looks`}</span>
                </motion.button>
              );
            })}
          </AnimatePresence>
          <Button variant="outline" className="w-full" onClick={onNew}><Plus /> New moodboard</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function NewBoardDialog({ open, onClose, seed }: { open: boolean; onClose: () => void; seed: InspoLook | null }) {
  const save = useSaveBoard();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title="New moodboard" description="Collect looks around a mood, a trip or a season.">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim()) return;
            await save.mutateAsync({ id: uid(), name: name.trim(), description: desc.trim() || null, inspoIds: seed ? [seed.id] : [], createdAt: new Date().toISOString() });
            toast.success("Moodboard created");
            setName("");
            setDesc("");
            onClose();
          }}
        >
          <Field label="Name" htmlFor="board-name"><Input id="board-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Amalfi in June" required /></Field>
          <Field label="Description" htmlFor="board-desc"><Textarea id="board-desc" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Linen, gold, sea-glass blues" /></Field>
          <Button type="submit" loading={save.isPending} className="w-full">Create board</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
