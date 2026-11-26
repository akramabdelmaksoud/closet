"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ExternalLink, Heart, Plus, ShoppingBag, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ItemVisual } from "@/components/garment/item-visual";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/misc";
import { allCategories, getCategory } from "@/lib/constants/categories";
import { colorName } from "@/lib/engine/color";
import { closetSummary } from "@/lib/engine/intelligence";
import { smartMatch } from "@/lib/engine/recommend";
import { useDeleteItem, useItems, useProfile, useSaveItem, useWishlist } from "@/lib/hooks/queries";
import { markBought, wishLink, wishTags } from "@/lib/items/status";
import { WOMEN_ONLY_CATEGORIES, audienceOf, personalContext, type Audience } from "@/lib/profile/traits";
import type { ClothingItem } from "@/lib/types";
import { formatCurrency, uid } from "@/lib/utils";

/** What to look for when a closet essential is missing (category + a classic shade). */
const ESSENTIAL_PIECES: Record<string, { category: string; color: string; name: string }> = {
  "neutral-hijab": { category: "hijabs", color: "#E7D7C3", name: "Neutral jersey hijab" },
  "black-hijab": { category: "hijabs", color: "#141414", name: "Black chiffon hijab" },
  abaya: { category: "abayas", color: "#151515", name: "Open-front abaya" },
  "white-shirt": { category: "shirts", color: "#FAFAFA", name: "White long-sleeve shirt" },
  "neutral-blazer": { category: "blazers", color: "#C9A27A", name: "Camel longline blazer" },
  "navy-blazer": { category: "blazers", color: "#1C2A4A", name: "Navy blazer" },
  "wide-trousers": { category: "trousers", color: "#151515", name: "Black wide-leg trousers" },
  "tailored-trousers": { category: "trousers", color: "#151515", name: "Black tailored trousers" },
  chinos: { category: "trousers", color: "#C9B48A", name: "Stone chinos" },
  "maxi-skirt": { category: "skirts", color: "#22345A", name: "Navy pleated maxi skirt" },
  "maxi-dress": { category: "dresses", color: "#22345A", name: "Long-sleeve maxi dress" },
  "dark-dress": { category: "dresses", color: "#111111", name: "Black midi dress" },
  "dark-jeans": { category: "jeans", color: "#2F4766", name: "Dark straight-leg jeans" },
  tee: { category: "t-shirts", color: "#FAFAFA", name: "White crew-neck tee" },
  knit: { category: "cardigans", color: "#B98B55", name: "Camel knit cardigan" },
  coat: { category: "coats", color: "#C9A27A", name: "Classic trench coat" },
  "white-sneakers": { category: "sneakers", color: "#F7F7F5", name: "White leather sneakers" },
  sneakers: { category: "sneakers", color: "#F7F7F5", name: "White leather sneakers" },
  "neutral-heels": { category: "heels", color: "#D9B8A0", name: "Nude block heels" },
  "leather-shoes": { category: "flats", color: "#3B2416", name: "Brown leather loafers" },
  "everyday-bag": { category: "bags", color: "#B98B55", name: "Structured tan tote" },
  watch: { category: "watches", color: "#C9A54A", name: "Classic gold watch" },
  belt: { category: "belts", color: "#5A3A26", name: "Brown leather belt" },
};

/** A free shop search (no tracking, no paid API), phrased for the person's style profile. */
function shopUrl(query: string, audience: Audience) {
  const q = audience === "men" ? `men's ${query}` : audience === "hijab" || audience === "modest" ? `modest ${query}` : query;
  return `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q)}`;
}

function blankPiece(name: string, category: string, color: string, audience: Audience, link?: string, price?: number | null): ClothingItem {
  const def = getCategory(category);
  const now = new Date().toISOString();
  return {
    id: uid(),
    name,
    group: def.group,
    category,
    images: [],
    colors: [color],
    primaryColor: color,
    pattern: "solid",
    tags: wishTags(link),
    seasons: ["all"],
    styles: audience === "hijab" || audience === "modest" ? ["modest"] : [],
    brand: null,
    price: price ?? null,
    notes: null,
    favorite: false,
    wearCount: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export default function WishlistPage() {
  const { data: profile } = useProfile();
  const { data: owned = [] } = useItems();
  const { data: wishlist = [], isLoading } = useWishlist();
  const save = useSaveItem();
  const del = useDeleteItem();
  const audience = audienceOf(profile);
  const ctx = useMemo(() => ({ occasion: "everyday" as const, ...personalContext(profile) }), [profile]);
  const [adding, setAdding] = useState(false);

  /** How many complete looks each wished-for piece would create with what she already owns. */
  const unlocks = useMemo(() => {
    const m = new Map<string, number>();
    for (const w of wishlist) m.set(w.id, smartMatch([...owned, { ...w, tags: [] }], w.id, ctx, 6).length);
    return m;
  }, [wishlist, owned, ctx]);

  const suggestions = useMemo(() => {
    if (!profile) return [];
    const missing = closetSummary(owned, audience).missing;
    return missing
      .map((e) => ({ essential: e, piece: ESSENTIAL_PIECES[e.key] }))
      .filter((s) => s.piece && (audience !== "men" || !WOMEN_ONLY_CATEGORIES.has(s.piece.category)))
      .filter((s) => !wishlist.some((w) => w.category === s.piece.category && w.name === s.piece.name))
      .slice(0, 6);
  }, [owned, wishlist, audience, profile]);

  const add = async (piece: ClothingItem) => {
    await save.mutateAsync(piece);
    toast.success("Added to your wishlist", { description: piece.name });
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Wishlist</p>
          <h1 className="mt-1 text-4xl font-semibold sm:text-5xl">Pieces you <span className="text-lux italic">want next</span></h1>
          <p className="mt-1 max-w-xl text-ink-muted">Save what&apos;s missing, see how many new looks each one unlocks, and shop it when you&apos;re ready.</p>
        </div>
        <Button onClick={() => setAdding(true)}><Plus /> Add a piece</Button>
      </header>

      {suggestions.length > 0 && (
        <section className="glass rounded-4xl p-5 sm:p-6">
          <p className="eyebrow flex items-center gap-1.5"><Sparkles className="size-3.5" /> Suggested for you</p>
          <p className="mt-1 text-sm text-ink-muted">Essentials your closet is missing — each one unlocks many new looks.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {suggestions.map(({ essential, piece }) => (
              <div key={essential.key} className="flex gap-3 rounded-3xl bg-white/70 p-3">
                <ItemVisual item={{ images: [], category: piece.category, primaryColor: piece.color, colors: [piece.color], pattern: "solid", name: piece.name }} className="size-20 shrink-0 rounded-2xl" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-tight text-ink">{essential.label}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-ink-muted">{essential.why}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => add(blankPiece(piece.name, piece.category, piece.color, audience))}><Heart /> Save</Button>
                    <Button size="sm" variant="ghost" asChild><a href={shopUrl(piece.name, audience)} target="_blank" rel="noopener noreferrer"><ShoppingBag /> Shop</a></Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-3xl font-semibold">My wishlist</h2>
        {isLoading ? null : !wishlist.length ? (
          <div className="mt-4"><EmptyState icon={<Heart className="size-7" />} title="Nothing on your wishlist yet" body="Save a suggestion above or add a piece you've been eyeing." /></div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence>
              {wishlist.map((w) => {
                const link = wishLink(w);
                const n = unlocks.get(w.id) ?? 0;
                return (
                  <motion.article key={w.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className="glass flex gap-3 rounded-3xl p-3">
                    <ItemVisual item={w} className="size-24 shrink-0 rounded-2xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink">{w.name}</p>
                      <p className="text-xs text-ink-muted">{colorName(w.primaryColor)} · {getCategory(w.category).label}{w.price ? ` · ${formatCurrency(w.price, profile?.currency)}` : ""}</p>
                      <p className="mt-1 text-xs font-semibold text-emerald-ink">{n ? `Works in ${n}${n >= 6 ? "+" : ""} new look${n === 1 ? "" : "s"}` : "Add a few more pieces to style it"}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <Button size="sm" variant="ghost" asChild>
                          <a href={link ?? shopUrl(`${colorName(w.primaryColor)} ${w.name}`, audience)} target="_blank" rel="noopener noreferrer">{link ? <ExternalLink /> : <ShoppingBag />} {link ? "Open" : "Shop"}</a>
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => save.mutate(markBought(w), { onSuccess: () => toast.success("Moved to your wardrobe", { description: "Add a photo of it any time." }) })}><Check /> I bought it</Button>
                        <Button size="icon-sm" variant="ghost" aria-label={`Remove ${w.name}`} onClick={() => del.mutate(w.id)}><Trash2 /></Button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </section>

      <AddWishDialog open={adding} onClose={() => setAdding(false)} audience={audience} onAdd={async (p) => { await add(p); setAdding(false); }} />
    </div>
  );
}

function AddWishDialog({ open, onClose, audience, onAdd }: { open: boolean; onClose: () => void; audience: Audience; onAdd: (p: ClothingItem) => Promise<void> }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("shirts");
  const [color, setColor] = useState("#C9A27A");
  const [link, setLink] = useState("");
  const [price, setPrice] = useState("");
  const cats = allCategories().filter((c) => audience !== "men" || !WOMEN_ONLY_CATEGORIES.has(c.slug)).filter((c) => !["socks", "sleepwear", "swimwear"].includes(c.slug));
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title="Add to wishlist" description="A piece you'd love to own.">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            void onAdd(blankPiece(name.trim(), category, color.toUpperCase(), audience, link, price ? Number(price) : null));
            setName("");
            setLink("");
            setPrice("");
          }}
        >
          <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sage satin hijab" autoFocus /></Field>
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <Field label="Category">
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {cats.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
              </Select>
            </Field>
            <Field label="Color"><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-11 w-16 cursor-pointer rounded-xl border border-ink/10 bg-white" aria-label="Color" /></Field>
          </div>
          <Field label="Link (optional)"><Input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" inputMode="url" /></Field>
          <Field label="Price (optional)"><Input value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" placeholder="0" /></Field>
          <Button type="submit" disabled={!name.trim()}><Heart /> Add to wishlist</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
