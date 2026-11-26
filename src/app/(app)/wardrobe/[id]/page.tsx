"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Heart, Pencil, Shirt, Sparkles, Trash2, Wand2, WashingMachine } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AiThinking, LuxuryLoader } from "@/components/fx/effects";
import { ItemVisual } from "@/components/garment/item-visual";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/misc";
import { getCategory } from "@/lib/constants/categories";
import { STYLE_LABEL } from "@/lib/constants/styles";
import { costPerWear } from "@/lib/engine/analytics";
import { colorName } from "@/lib/engine/color";
import { useDeleteItem, useItem, useLogWear, useOutfits, useProfile, useSaveItem } from "@/lib/hooks/queries";
import { useUi } from "@/lib/store/ui";
import { creditFor } from "@/lib/data/image-manifest";
import { getRepo } from "@/lib/data/repo";
import { isInLaundry, visibleTags, withLaundry } from "@/lib/items/status";
import { PRESS_FAILURE_COPY, pressPhoto, urlToDataUrl } from "@/lib/image/studio";
import { PAID_AI } from "@/lib/ai/flags";
import { cn, formatCurrency, relativeDays } from "@/lib/utils";

export default function ItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: item, isLoading } = useItem(id);
  const { data: outfits = [] } = useOutfits();
  const { data: profile } = useProfile();
  const openEdit = useUi((s) => s.openEditItem);
  const save = useSaveItem();
  const del = useDeleteItem();
  const wear = useLogWear();
  const [active, setActive] = useState(0);
  const [ironing, setIroning] = useState(false);

  if (isLoading) return <div className="grid min-h-[50dvh] place-items-center"><LuxuryLoader /></div>;
  if (!item) return <EmptyState title="Piece not found" body="It may have been removed." action={<Button asChild variant="outline"><Link href="/wardrobe">Back to wardrobe</Link></Button>} />;

  const cat = getCategory(item.category);
  const cpw = costPerWear(item);
  const inLooks = outfits.filter((o) => o.itemIds.includes(item.id));
  const images = item.images.length ? item.images : [""];

  /** Re-iron the photo she's looking at with AI and save it in place. */
  const ironPhoto = async () => {
    const src = item.images[active];
    if (!src || ironing) return;
    setIroning(true);
    try {
      const label = cat.label.replace(/s$/, "").toLowerCase();
      const hint = item.name.toLowerCase().includes(label) ? item.name : `${item.name} (${label})`;
      const st = await pressPhoto(await urlToDataUrl(src), hint, cat.slot);
      if (st.mode !== "ai" && PAID_AI && st.reason !== "no-key") {
        toast.warning("Not ironed", { description: PRESS_FAILURE_COPY[st.reason ?? "error"], duration: 9000 });
        return;
      }
      const url = await (await getRepo()).uploadImage(st.dataUrl, st.blob);
      await save.mutateAsync({ ...item, images: item.images.map((x, i) => (i === active ? url : x)) });
      toast.success(st.mode === "ai" ? "Ironed & styled by RR AI" : "Steamed & studio-framed", { description: "Your piece looks freshly pressed." });
    } catch {
      toast.error("Couldn't iron this photo", { description: "Please try again." });
    } finally {
      setIroning(false);
    }
  };

  return (
    <div>
      <button type="button" onClick={() => router.back()} className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" /> Back
      </button>
      <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <div className="glass relative overflow-hidden rounded-[2.25rem] p-2">
            <AnimatePresence mode="wait">
              <motion.div key={active} initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                <ItemVisual item={{ ...item, images: images[active] ? [images[active]] : [] }} className="aspect-[4/5] rounded-[1.9rem]" />
              </motion.div>
            </AnimatePresence>
            {ironing && (
              <div className="absolute inset-2 grid place-items-center rounded-[1.9rem] bg-white/75 backdrop-blur-sm">
                <AiThinking messages={["Steaming out wrinkles", "Ironing the fabric", "Shaping sleeves & hem", "Setting the studio light", "Almost perfect, up to a minute"]} />
              </div>
            )}
          </div>
          <Button
            variant={isInLaundry(item) ? "primary" : "outline"}
            size="sm"
            className="mr-2 mt-3"
            onClick={() => save.mutate(withLaundry(item, !isInLaundry(item)), { onSuccess: () => toast.success(isInLaundry(item) ? "Back in your closet" : "Marked as in the wash", { description: isInLaundry(item) ? "It can be suggested again." : "It won't be suggested until it's clean." }) })}
          >
            <WashingMachine /> {isInLaundry(item) ? "Clean — back in closet" : "In the wash"}
          </Button>
          {item.images[active] && (
            <Button variant="outline" size="sm" className="mt-3" onClick={ironPhoto} loading={ironing}>
              <Wand2 /> {PAID_AI ? "Iron with AI" : "Steam & frame"}
            </Button>
          )}
          {creditFor(item.images[active]) && (
            <p className="mt-2 px-2 text-[0.65rem] text-ink-muted">
              Sample photo:{" "}
              <a href={creditFor(item.images[active])!.landing} target="_blank" rel="noopener noreferrer" className="underline hover:text-ink">{creditFor(item.images[active])!.creator}</a>
              {" · "}
              <a href={creditFor(item.images[active])!.licenseUrl} target="_blank" rel="noopener noreferrer license" className="underline hover:text-ink">{creditFor(item.images[active])!.license}</a>
            </p>
          )}
          {item.images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-none">
              {item.images.map((src, i) => (
                <button key={i} type="button" onClick={() => setActive(i)} className={cn("size-16 shrink-0 overflow-hidden rounded-2xl ring-2 transition", active === i ? "ring-emerald" : "ring-transparent opacity-70")} aria-label={`View photo ${i + 1}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="eyebrow">{cat.label}{item.brand ? ` · ${item.brand}` : ""}</p>
          <h1 className="mt-2 text-5xl font-semibold leading-tight">{item.name}</h1>
          <div className="mt-4 flex flex-wrap gap-2">
            {item.colors.map((c) => (
              <span key={c} className="inline-flex items-center gap-2 rounded-full bg-white/80 py-1 pl-1 pr-3 text-xs font-semibold text-ink-soft shadow-pearl">
                <span className="size-5 rounded-full ring-1 ring-ink/10" style={{ background: c }} /> {colorName(c)}
              </span>
            ))}
            <Badge>{item.pattern}</Badge>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { k: "Worn", v: `${item.wearCount}×` },
              { k: "Last worn", v: relativeDays(item.lastWornAt) },
              { k: "Price", v: formatCurrency(item.price, profile?.currency) },
              { k: "Cost / wear", v: cpw == null ? "—" : formatCurrency(cpw, profile?.currency) },
            ].map((s) => (
              <div key={s.k} className="glass rounded-3xl p-4">
                <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-muted">{s.k}</dt>
                <dd className="mt-1 font-display text-2xl font-semibold">{s.v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 space-y-3 text-sm">
            <Row label="Seasons">{item.seasons.map((s) => <Badge key={s} tone="emerald">{s}</Badge>)}</Row>
            {item.styles.length > 0 && <Row label="Style">{item.styles.map((s) => <Badge key={s} tone="royal">{STYLE_LABEL[s]}</Badge>)}</Row>}
            {visibleTags(item.tags).length > 0 && <Row label="Tags">{visibleTags(item.tags).map((t) => <Badge key={t}>#{t}</Badge>)}</Row>}
            {item.purchaseDate && <Row label="Purchased"><span className="text-ink-soft">{new Date(item.purchaseDate).toLocaleDateString()}</span></Row>}
            {item.notes && <p className="rounded-3xl bg-white/60 p-4 italic text-ink-soft">“{item.notes}”</p>}
          </div>

          <div className="mt-7 flex flex-wrap gap-2">
            <Button asChild><Link href={`/stylist?anchor=${item.id}`}><Sparkles /> Style this piece</Link></Button>
            <Button variant="outline" loading={wear.isPending} onClick={() => wear.mutate([item.id], { onSuccess: () => toast.success("Logged as worn today") })}><Shirt /> Wore it today</Button>
            <Button variant="ghost" onClick={() => save.mutate({ ...item, favorite: !item.favorite })} aria-pressed={item.favorite}>
              <Heart className={cn(item.favorite && "fill-emerald text-emerald")} /> {item.favorite ? "Favorited" : "Favorite"}
            </Button>
            <Button variant="ghost" onClick={() => openEdit(item)}><Pencil /> Edit</Button>
            <Button
              variant="ghost"
              className="text-[#B42335] hover:bg-[#B42335]/10"
              onClick={async () => {
                if (!confirm(`Remove “${item.name}” from your closet?`)) return;
                await del.mutateAsync(item.id);
                toast.success("Piece removed");
                router.push("/wardrobe");
              }}
            >
              <Trash2 /> Delete
            </Button>
          </div>

          {inLooks.length > 0 && (
            <div className="mt-8">
              <p className="eyebrow mb-2">Featured in {inLooks.length} look{inLooks.length > 1 ? "s" : ""}</p>
              <div className="flex flex-wrap gap-2">
                {inLooks.map((o) => (
                  <Link key={o.id} href={`/outfits/builder?id=${o.id}`} className="rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-ink-soft shadow-pearl hover:text-ink">{o.name}</Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-24 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">{label}</span>
      {children}
    </div>
  );
}
