"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Flame, FolderPlus, Heart, Plus, Trash2, Wand2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { GarmentArt } from "@/components/garment/garment-art";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Chip, EmptyState } from "@/components/ui/misc";
import { colorName } from "@/lib/engine/color";
import { generateOutfits } from "@/lib/engine/recommend";
import { useBoards, useDeleteBoard, useItems, useProfile, useSaveBoard, useSavedInspo, useToggleInspo } from "@/lib/hooks/queries";
import { ALL_LOOKS, INSPO_CATEGORIES, TREND_SOURCES, categoriesFor, looksFor, type InspoCategory, type InspoLook } from "@/lib/inspo";

const TRENDING = new Set(INSPO_CATEGORIES.filter((c) => c.trending).map((c) => c.key));
import { INSPO_IMAGES } from "@/lib/data/image-manifest";
import type { Moodboard } from "@/lib/types";
import { cn, uid } from "@/lib/utils";
import { audienceOf, personalContext } from "@/lib/profile/traits";

type View = "feed" | "saved" | "boards";

export default function InspoPage() {
  const [view, setView] = useState<View>("feed");
  const { data: profile } = useProfile();
  const [chosenCat, setCat] = useState<InspoCategory | "all" | "trending" | null>(null);
  const cat = chosenCat ?? (profile?.wearsHijab ? "hijabi" : "trending");
  const { data: saved = [] } = useSavedInspo();
  const { data: boards = [] } = useBoards();
  const [boardFor, setBoardFor] = useState<InspoLook | null>(null);
  const [newBoard, setNewBoard] = useState(false);

  const audience = audienceOf(profile);
  const pool = useMemo(() => looksFor(audience), [audience]);
  const cats = useMemo(() => categoriesFor(audience), [audience]);
  const looks = useMemo(() => {
    const base = view === "saved" ? pool.filter((l) => saved.includes(l.id)) : pool;
    const list =
      cat === "all" ? base
        : cat === "trending" ? base.filter((l) => TRENDING.has(l.category))
          : cat === "hijabi" ? base.filter((l) => l.hijabi)
            : base.filter((l) => l.category === cat);
    // Hijab-first: hijabi versions lead every category.
    return profile?.wearsHijab ? [...list].sort((a, b) => Number(!!b.hijabi) - Number(!!a.hijabi)) : list;
  }, [view, cat, saved, pool, profile?.wearsHijab]);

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
          {profile?.wearsHijab && <Chip active={cat === "hijabi"} onClick={() => setCat("hijabi")}>Hijabi Edit</Chip>}
          <Chip active={cat === "trending"} onClick={() => setCat("trending")}><Flame className="size-3.5" /> Trending 2026</Chip>
          <Chip active={cat === "all"} onClick={() => setCat("all")}>All</Chip>
          {cats.filter((c) => !(profile?.wearsHijab && c.key === "hijabi")).map((c) => <Chip key={c.key} active={cat === c.key} onClick={() => setCat(c.key)}>{c.label}</Chip>)}
        </div>
      )}

      {view === "feed" && cat === "trending" && (
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative mt-5 overflow-hidden rounded-4xl bg-gradient-to-br from-[#0B5E55] via-[#0A6F7A] to-[#1A4FCC] p-6 text-white shadow-lift">
          <div className="absolute -right-16 -top-16 size-64 rounded-full bg-aqua/30 blur-3xl" aria-hidden />
          <p className="relative text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-aqua">The 2026 trend edit</p>
          <h2 className="relative mt-1 font-display text-3xl font-semibold text-white">What&apos;s rising right now</h2>
          {profile?.wearsHijab && <p className="relative mt-1 text-sm text-white/85">Every trend comes with hijabi versions — styled for you first.</p>}
          <div className="relative mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {cats.filter((c) => c.trending).map((c) => (
              <button key={c.key} type="button" onClick={() => setCat(c.key)} className="rounded-3xl bg-white/10 p-3.5 text-left backdrop-blur transition hover:bg-white/20">
                <p className="font-display text-xl font-semibold text-white">{c.label}</p>
                <p className="mt-0.5 text-xs text-white/80">{c.blurb}</p>
              </button>
            ))}
          </div>
          <p className="relative mt-4 text-[0.7rem] text-white/70">
            Trend direction from{" "}
            {TREND_SOURCES.map((s, i) => (
              <span key={s.url}>{i > 0 && " and "}<a href={s.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">{s.label}</a></span>
            ))}
            . Photos are openly licensed.
          </p>
        </motion.section>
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
  const photo = INSPO_IMAGES[look.id];
  if (photo) {
    return (
      <div className={cn("relative overflow-hidden bg-ice-soft", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.src} alt={look.title} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent" aria-hidden />
      </div>
    );
  }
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
  const { data: profile } = useProfile();
  const router = useRouter();
  const label = INSPO_CATEGORIES.find((c) => c.key === look.category)!;

  const recreate = () => {
    const [best] = generateOutfits(items, { occasion: look.category === "business-chic" ? "work" : look.category === "travel" ? "travel" : look.category === "glamoratti" ? "dinner" : "everyday", style: label.style, paletteBias: look.palette, ...personalContext(profile) }, { count: 1 });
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
        <p className="flex items-center gap-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-emerald-deep">
          {label.trending && <Flame className="size-3 text-royal-deep" aria-label="Trending" />}
          {label.label}
          {look.hijabi && look.category !== "hijabi" && <span className="rounded-full bg-aqua/50 px-1.5 py-0.5 text-[0.55rem] tracking-[0.12em] text-emerald-ink">Hijabi</span>}
        </p>
        <h3 className="font-display text-xl font-semibold leading-tight">{look.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">{look.note}</p>
        <div className="mt-2 flex gap-1" aria-label={`Palette: ${look.palette.map(colorName).join(", ")}`}>
          {look.palette.map((c) => <span key={c} className="size-4 rounded-full ring-1 ring-ink/10" style={{ background: c }} title={colorName(c)} />)}
        </div>
        {INSPO_IMAGES[look.id] && (
          <p className="mt-2 truncate text-[0.6rem] text-ink-muted">
            Photo:{" "}
            <a href={INSPO_IMAGES[look.id].landing} target="_blank" rel="noopener noreferrer" className="underline hover:text-ink">{INSPO_IMAGES[look.id].creator}</a>
            {" · "}
            <a href={INSPO_IMAGES[look.id].licenseUrl} target="_blank" rel="noopener noreferrer license" className="underline hover:text-ink">{INSPO_IMAGES[look.id].license}</a>
          </p>
        )}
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
        const looks = b.inspoIds.map((id) => ALL_LOOKS.find((l) => l.id === id)).filter((x): x is InspoLook => !!x);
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
