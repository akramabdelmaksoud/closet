"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ImagePlus, Plus, Sparkles, Wand2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/field";
import { Chip } from "@/components/ui/misc";
import { AiThinking } from "@/components/fx/effects";
import { CATEGORY_GROUPS, allCategories, getCategory } from "@/lib/constants/categories";
import { PATTERNS, SEASONS, STYLE_TYPES } from "@/lib/constants/styles";
import { colorName, normalizeHex } from "@/lib/engine/color";
import { analyzeImage, compressImage } from "@/lib/image/analyze";
import { PRESS_FAILURE_COPY, pressPhoto, urlToDataUrl } from "@/lib/image/studio";
import { PAID_AI } from "@/lib/ai/flags";
import { visibleTags } from "@/lib/items/status";
import { getRepo } from "@/lib/data/repo";
import { useAddCategory, useCategories, useSaveItem } from "@/lib/hooks/queries";
import { useUi } from "@/lib/store/ui";
import type { CategoryDef, ClothingItem, Pattern, Season, Slot, StyleType } from "@/lib/types";
import { cn, slugify, uid } from "@/lib/utils";
import { GarmentArt } from "./garment-art";

type Draft = Omit<ClothingItem, "id" | "createdAt" | "wearCount"> & { id?: string; createdAt?: string; wearCount?: number };

const blank = (): Draft => ({
  name: "",
  group: "tops",
  category: "shirts",
  images: [],
  colors: ["#F6F1E4"],
  primaryColor: "#F6F1E4",
  pattern: "solid",
  tags: [],
  seasons: ["all"],
  styles: [],
  brand: "",
  price: null,
  notes: "",
  favorite: false,
  lastWornAt: null,
  purchaseDate: "",
});

export function ItemFormDialog() {
  const { itemDialogOpen, editingItem, presetCategory, closeItemDialog } = useUi();
  const [draft, setDraft] = useState<Draft>(blank);
  const [analyzing, setAnalyzing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [customOpen, setCustomOpen] = useState(false);
  const [custom, setCustom] = useState<{ label: string; slot: Slot }>({ label: "", slot: "other" });
  const blobs = useRef(new Map<string, Blob>());
  const originals = useRef(new Map<string, string>());
  const studioOf = useRef(new Map<string, string>());
  const [pressing, setPressing] = useState(false);
  const [studioOn, setStudioOn] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);
  const save = useSaveItem();
  const addCategory = useAddCategory();
  useCategories();

  useEffect(() => {
    if (itemDialogOpen) {
      setDraft(
        editingItem
          ? { ...editingItem, brand: editingItem.brand ?? "", notes: editingItem.notes ?? "", purchaseDate: editingItem.purchaseDate ?? "" }
          : presetCategory
            ? { ...blank(), category: presetCategory, group: getCategory(presetCategory).group, styles: presetCategory === "hijabs" || presetCategory === "abayas" ? ["modest"] : [] }
            : blank(),
      );
      blobs.current.clear();
      setTagInput("");
    }
  }, [itemDialogOpen, editingItem, presetCategory]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const runRecognition = useCallback(async (dataUrl: string, isFirst: boolean): Promise<{ category?: string; name?: string }> => {
    setAnalyzing(true);
    let found: { category?: string; name?: string } = {};
    try {
      const local = await analyzeImage(dataUrl);
      if (isFirst) {
        setDraft((d) => ({ ...d, colors: local.colors.length ? local.colors : d.colors, primaryColor: local.primaryColor, pattern: local.pattern }));
      }
      const res = !PAID_AI ? null : await fetch("/api/stylist/recognize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: dataUrl }), signal: AbortSignal.timeout(30_000) })
        .then((r) => r.json())
        .catch(() => null);
      if (res?.available && res.result && isFirst) {
        const r = res.result;
        found = { category: r.category, name: r.name };
        setDraft((d) => ({
          ...d,
          name: d.name || r.name,
          category: r.category ?? d.category,
          group: r.category ? getCategory(r.category).group : d.group,
          colors: r.colors?.length ? r.colors : d.colors,
          primaryColor: r.colors?.[0] ?? d.primaryColor,
          pattern: r.pattern ?? d.pattern,
          styles: r.styles?.length ? r.styles : d.styles,
          seasons: r.seasons?.length ? r.seasons : d.seasons,
          tags: Array.from(new Set([...d.tags, ...(r.tags ?? [])])),
        }));
        toast.success("AI recognized your piece", { description: `${r.name} · ${colorName(r.colors?.[0] ?? local.primaryColor)}` });
      } else if (isFirst) {
        setDraft((d) => ({ ...d, name: d.name || `${colorName(local.primaryColor)} ${getCategory(d.category).label.replace(/s$/, "")}` }));
        toast.success("Colors & pattern detected", { description: `${colorName(local.primaryColor)} · ${local.pattern}` });
      }
    } catch {
      toast.error("Couldn't analyze that image");
    } finally {
      setAnalyzing(false);
    }
    return found;
  }, []);

  /**
   * Iron & style a photo with AI (falls back to on-device cleanup and says why).
   * The hint tells the AI what the piece is. It never guesses from the untouched default category,
   * or a hijab could be "ironed" into a shirt.
   */
  const toStudio = async (dataUrl: string, known?: { category?: string; name?: string }) => {
    const chosen = draft.name || editingItem || presetCategory || draft.category !== blank().category;
    const category = known?.category ?? (chosen ? draft.category : undefined);
    const def = category ? getCategory(category) : undefined;
    const label = def ? def.label.replace(/s$/, "").toLowerCase() : undefined;
    const name = known?.name ?? draft.name;
    const hint = [name, label && !name.toLowerCase().includes(label) ? `(${label})` : ""].filter(Boolean).join(" ").trim() || undefined;
    return pressPhoto(dataUrl, hint, def?.slot);
  };

  const reportPress = (st: Awaited<ReturnType<typeof toStudio>>) => {
    if (st.mode === "ai") toast.success("Ironed & styled by RR AI", { description: "Wrinkles steamed out, neatly shaped on a studio backdrop." });
    else if (!PAID_AI || st.reason === "no-key") toast.success("Steamed & studio-framed", { description: "Creases softened and centered on a clean backdrop — on your phone, for free." });
    else toast.warning("Not ironed", { description: PRESS_FAILURE_COPY[st.reason ?? "error"], duration: 9000 });
  };

  const addFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/")).slice(0, 6);
    if (!list.length) return;
    const firstBatch = draft.images.length === 0;
    for (const [idx, file] of list.entries()) {
      const original = await compressImage(file);
      let finalUrl = original.dataUrl;
      blobs.current.set(original.dataUrl, original.blob);
      // Recognize first (on the original photo) so the AI irons it as what it really is.
      const known = idx === 0 && firstBatch ? await runRecognition(original.dataUrl, true) : undefined;
      if (studioOn) {
        setPressing(true);
        try {
          const st = await toStudio(original.dataUrl, known);
          blobs.current.set(st.dataUrl, st.blob);
          originals.current.set(st.dataUrl, original.dataUrl);
          finalUrl = st.dataUrl;
          if (idx === 0) reportPress(st);
        } catch {
          // keep the original if cleanup fails
        } finally {
          setPressing(false);
        }
      }
      setDraft((d) => ({ ...d, images: [...d.images, finalUrl].slice(0, 8) }));
    }
  };

  /** Swap a photo between its studio version and the original. */
  const toggleStudio = async (i: number) => {
    const src = draft.images[i];
    const orig = originals.current.get(src);
    if (orig) {
      studioOf.current.set(orig, src);
      setDraft((d) => ({ ...d, images: d.images.map((x, j) => (j === i ? orig : x)) }));
      return;
    }
    const cached = studioOf.current.get(src);
    if (cached) {
      setDraft((d) => ({ ...d, images: d.images.map((x, j) => (j === i ? cached : x)) }));
      return;
    }
    setPressing(true);
    try {
      const st = await toStudio(await urlToDataUrl(src));
      reportPress(st);
      blobs.current.set(st.dataUrl, st.blob);
      originals.current.set(st.dataUrl, src);
      setDraft((d) => ({ ...d, images: d.images.map((x, j) => (j === i ? st.dataUrl : x)) }));
    } catch {
      toast.error("Couldn't load that photo to iron it");
    } finally {
      setPressing(false);
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return toast.error("Give your piece a name");
    try {
      const repo = await getRepo();
      const images = await Promise.all(
        draft.images.map((src) => (src.startsWith("data:") && blobs.current.get(src) ? repo.uploadImage(src, blobs.current.get(src)!) : Promise.resolve(src))),
      );
      const now = new Date().toISOString();
      const item: ClothingItem = {
        ...draft,
        id: draft.id ?? uid(),
        name: draft.name.trim(),
        images,
        colors: draft.colors.map(normalizeHex),
        primaryColor: normalizeHex(draft.colors[0] ?? draft.primaryColor),
        group: getCategory(draft.category).group,
        brand: draft.brand?.trim() || null,
        notes: draft.notes?.trim() || null,
        price: draft.price == null || Number.isNaN(draft.price) ? null : Number(draft.price),
        purchaseDate: draft.purchaseDate || null,
        wearCount: draft.wearCount ?? 0,
        createdAt: draft.createdAt ?? now,
        updatedAt: now,
      };
      await save.mutateAsync(item);
      toast.success(editingItem ? "Piece updated" : "Added to your closet", { description: item.name });
      closeItemDialog();
    } catch (err) {
      toast.error("Couldn't save", { description: err instanceof Error ? err.message : undefined });
    }
  };

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const createCustom = async () => {
    if (!custom.label.trim()) return;
    const def: CategoryDef = { slug: `custom-${slugify(custom.label)}`, label: custom.label.trim(), group: "custom", slot: custom.slot, formality: 3, warmth: custom.slot === "outer" ? 3 : 1, custom: true };
    await addCategory.mutateAsync(def);
    setDraft((d) => ({ ...d, category: def.slug, group: "custom" }));
    setCustomOpen(false);
    setCustom({ label: "", slot: "other" });
    toast.success(`Category “${def.label}” created`);
  };

  const cats = allCategories();

  return (
    <Dialog open={itemDialogOpen} onOpenChange={(o) => !o && closeItemDialog()}>
      <DialogContent title={editingItem ? "Edit piece" : "Add a piece"} description="Drop a photo — RR AI detects color, pattern and category for you." className="sm:w-[min(94vw,820px)]">
        <form onSubmit={onSubmit} className="grid gap-6 md:grid-cols-[280px_1fr]">
          {/* Media */}
          <div>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); void addFiles(e.dataTransfer.files); }}
              className={cn(
                "relative aspect-[4/5] overflow-hidden rounded-[1.75rem] border-2 border-dashed transition-all duration-300",
                dragging ? "scale-[1.02] border-emerald bg-aqua/20" : "border-ink/10 bg-white/60",
              )}
            >
              {draft.images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={draft.images[0]} alt="Primary photo" className="h-full w-full object-cover" />
              ) : (
                <div className="absolute inset-0 opacity-60">
                  <GarmentArt category={draft.category} color={draft.colors[0] ?? "#E6E9EE"} accent={draft.colors[1]} pattern={draft.pattern} className="p-10" />
                </div>
              )}
              <button type="button" onClick={() => fileRef.current?.click()} className="absolute inset-0 flex flex-col items-center justify-end gap-2 bg-gradient-to-t from-white/90 via-white/10 to-transparent p-5 text-center">
                <span className="grid size-12 place-items-center rounded-full bg-lux-gradient text-white shadow-glow"><ImagePlus className="size-5" /></span>
                <span className="text-sm font-semibold text-ink">{draft.images.length ? "Add more photos" : "Drop photos or browse"}</span>
                <span className="text-xs text-ink-muted">JPG, PNG or WebP · up to 6 at once</span>
              </button>
              <AnimatePresence>
                {(analyzing || pressing) && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 grid place-items-center bg-white/70 backdrop-blur-sm">
                    <motion.div className="absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-aqua/50 to-transparent" animate={{ y: ["-20%", "420%"] }} transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }} />
                    <AiThinking messages={pressing ? ["Steaming out wrinkles", "Ironing the fabric", "Shaping sleeves & hem", "Setting the studio light", "Almost perfect, up to a minute"] : ["Recognizing your piece", "Reading colors & fabric"]} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => e.target.files && addFiles(e.target.files)} aria-label="Upload photos" />
            <label className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-white/60 px-3.5 py-2.5">
              <span className="text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-ink"><Wand2 className="size-3.5 text-emerald-deep" /> {PAID_AI ? "Iron & style with AI" : "Steam & studio-frame"}</span>
                <span className="text-ink-muted">Wrinkle-free, neatly shaped, studio backdrop</span>
              </span>
              <Switch label="Iron and style photos with AI" checked={studioOn} onChange={setStudioOn} />
            </label>
            {draft.images.length > 0 && (
              <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-none">
                {draft.images.map((src, i) => (
                  <div key={src.slice(-40) + i} className="relative size-16 shrink-0 overflow-hidden rounded-xl ring-1 ring-ink/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
                    <button type="button" onClick={() => set("images", draft.images.filter((_, j) => j !== i))} className="absolute right-0.5 top-0.5 grid size-5 place-items-center rounded-full bg-white/90" aria-label={`Remove photo ${i + 1}`}>
                      <X className="size-3" />
                    </button>
                    <button type="button" onClick={() => toggleStudio(i)} disabled={pressing} className="absolute inset-x-0.5 bottom-0.5 rounded-md bg-ink/75 py-0.5 text-[0.55rem] font-semibold text-white" aria-label={originals.current.has(src) ? `Show original photo ${i + 1}` : `Iron photo ${i + 1} with AI`}>
                      {originals.current.has(src) ? "Original" : "Iron ✦"}
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Colors</p>
              <div className="flex flex-wrap items-center gap-2">
                {draft.colors.map((c, i) => (
                  <label key={i} className="group relative">
                    <span className="block size-10 cursor-pointer rounded-full shadow-pearl ring-2 ring-white transition group-hover:scale-110" style={{ background: c }} title={colorName(c)} />
                    <input type="color" value={normalizeHex(c)} onChange={(e) => { const next = [...draft.colors]; next[i] = e.target.value.toUpperCase(); setDraft((d) => ({ ...d, colors: next, primaryColor: next[0] })); }} className="sr-only" aria-label={`Color ${i + 1}: ${colorName(c)}`} />
                    {draft.colors.length > 1 && (
                      <button type="button" onClick={() => set("colors", draft.colors.filter((_, j) => j !== i))} className="absolute -right-1 -top-1 hidden size-4 place-items-center rounded-full bg-white text-ink shadow group-hover:grid" aria-label={`Remove color ${i + 1}`}>
                        <X className="size-2.5" />
                      </button>
                    )}
                  </label>
                ))}
                {draft.colors.length < 4 && (
                  <button type="button" onClick={() => set("colors", [...draft.colors, "#C9CED6"])} className="grid size-10 place-items-center rounded-full border border-dashed border-ink/20 text-ink-soft hover:border-emerald" aria-label="Add color">
                    <Plus className="size-4" />
                  </button>
                )}
              </div>
              <p className="mt-2 text-xs text-ink-muted">{draft.colors.map(colorName).join(" · ")}</p>
            </div>
          </div>

          {/* Details */}
          <div className="grid content-start gap-4">
            <Field label="Name" htmlFor="item-name">
              <Input id="item-name" value={draft.name} onChange={(e) => set("name", e.target.value)} placeholder="Ivory silk shirt" required />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Category" htmlFor="item-cat">
                <Select id="item-cat" value={draft.category} onChange={(e) => (e.target.value === "__new" ? setCustomOpen(true) : setDraft((d) => ({ ...d, category: e.target.value, group: getCategory(e.target.value).group })))}>
                  {CATEGORY_GROUPS.map((g) => {
                    const list = cats.filter((c) => c.group === g.key);
                    if (!list.length) return null;
                    return (
                      <optgroup key={g.key} label={g.label}>
                        {list.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                      </optgroup>
                    );
                  })}
                  <option value="__new">+ New custom category…</option>
                </Select>
              </Field>
              <Field label="Pattern" htmlFor="item-pattern">
                <Select id="item-pattern" value={draft.pattern} onChange={(e) => set("pattern", e.target.value as Pattern)}>
                  {PATTERNS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
                </Select>
              </Field>
            </div>
            <AnimatePresence>
              {customOpen && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="grid grid-cols-[1fr_auto_auto] items-end gap-2 rounded-2xl bg-ice-soft p-3">
                    <Field label="Custom category" htmlFor="custom-label">
                      <Input id="custom-label" value={custom.label} onChange={(e) => setCustom((c) => ({ ...c, label: e.target.value }))} placeholder="Hair accessories" />
                    </Field>
                    <Select aria-label="Acts as" value={custom.slot} onChange={(e) => setCustom((c) => ({ ...c, slot: e.target.value as Slot }))} className="w-32">
                      <option value="other">Extra</option>
                      <option value="top">Top</option>
                      <option value="bottom">Bottom</option>
                      <option value="outer">Layer</option>
                      <option value="shoes">Shoes</option>
                      <option value="bag">Bag</option>
                      <option value="jewelry">Jewelry</option>
                    </Select>
                    <Button type="button" size="md" onClick={createCustom} loading={addCategory.isPending}>Create</Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Brand" htmlFor="item-brand">
                <Input id="item-brand" value={draft.brand ?? ""} onChange={(e) => set("brand", e.target.value)} placeholder="Maison…" />
              </Field>
              <Field label="Price" htmlFor="item-price">
                <Input id="item-price" type="number" inputMode="decimal" min={0} step="0.01" value={draft.price ?? ""} onChange={(e) => set("price", e.target.value === "" ? null : Number(e.target.value))} placeholder="0.00" />
              </Field>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Season</p>
              <div className="flex flex-wrap gap-2">
                {SEASONS.map((s) => (
                  <Chip key={s.key} active={draft.seasons.includes(s.key)} onClick={() => set("seasons", s.key === "all" ? ["all"] : toggle(draft.seasons.filter((x) => x !== "all"), s.key as Season))}>{s.label}</Chip>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Style</p>
              <div className="flex flex-wrap gap-2">
                {STYLE_TYPES.map((s) => (
                  <Chip key={s.key} active={draft.styles.includes(s.key)} onClick={() => set("styles", toggle(draft.styles, s.key as StyleType))}>{s.label}</Chip>
                ))}
              </div>
            </div>
            <Field label="Tags" htmlFor="item-tags" hint="Press Enter to add — e.g. silk, vintage, gift">
              <div className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-2xl border border-ink/10 bg-white/75 px-3 py-2 focus-within:border-emerald focus-within:ring-4 focus-within:ring-aqua/40">
                {visibleTags(draft.tags).map((t) => (
                  <span key={t} className="inline-flex items-center gap-1 rounded-full bg-aqua/40 px-2.5 py-1 text-xs font-semibold text-emerald-ink">
                    {t}
                    <button type="button" onClick={() => set("tags", draft.tags.filter((x) => x !== t))} aria-label={`Remove tag ${t}`}><X className="size-3" /></button>
                  </span>
                ))}
                <input
                  id="item-tags"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === ",") && tagInput.trim()) {
                      e.preventDefault();
                      set("tags", Array.from(new Set([...draft.tags, tagInput.trim().toLowerCase()])));
                      setTagInput("");
                    }
                  }}
                  className="min-w-[100px] flex-1 bg-transparent text-sm outline-none"
                  placeholder={visibleTags(draft.tags).length ? "" : "Add a tag"}
                />
              </div>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Purchase date" htmlFor="item-date">
                <Input id="item-date" type="date" value={draft.purchaseDate ?? ""} onChange={(e) => set("purchaseDate", e.target.value)} />
              </Field>
              <Field label="Times worn" htmlFor="item-wears">
                <Input id="item-wears" type="number" min={0} value={draft.wearCount ?? 0} onChange={(e) => set("wearCount", Math.max(0, Number(e.target.value)))} />
              </Field>
            </div>
            <Field label="Notes" htmlFor="item-notes">
              <Textarea id="item-notes" value={draft.notes ?? ""} onChange={(e) => set("notes", e.target.value)} placeholder="Dry clean only. Pairs beautifully with gold jewelry." />
            </Field>
            <div className="flex items-center justify-between gap-3 pt-2">
              {editingItem ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted"><Sparkles className="size-3.5" /> Added {new Date(editingItem.createdAt).toLocaleDateString()}</span>
              ) : <span />}
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={closeItemDialog}>Cancel</Button>
                <Button type="submit" loading={save.isPending} disabled={analyzing || pressing}>
                  {editingItem ? "Save changes" : "Add to closet"}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
