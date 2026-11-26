"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, Check, ChevronDown, PersonStanding, Shirt, Sparkles, Wand2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { useLogWear, useSaveOutfit } from "@/lib/hooks/queries";
import { paletteStory } from "@/lib/engine/recommend";
import { OCCASION_LABEL, STYLE_LABEL } from "@/lib/constants/styles";
import type { ClothingItem, GeneratedOutfit } from "@/lib/types";
import { cn, uid } from "@/lib/utils";
import { OutfitCollage, ScoreBreakdownBars, ScoreRing } from "./outfit-visuals";

export function GeneratedOutfitCard({
  outfit,
  items,
  onRegenerate,
  className,
  compact,
}: {
  outfit: GeneratedOutfit;
  items: ClothingItem[];
  onRegenerate?: () => void;
  className?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const saveOutfit = useSaveOutfit();
  const logWear = useLogWear();
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(false);
  const pieces = outfit.itemIds.map((id) => items.find((i) => i.id === id)).filter((x): x is ClothingItem => !!x);

  const save = async () => {
    const now = new Date().toISOString();
    await saveOutfit.mutateAsync({
      id: uid(),
      name: outfit.title,
      itemIds: outfit.itemIds,
      occasion: outfit.occasion,
      style: outfit.style ?? null,
      score: outfit.score,
      favorite: false,
      createdAt: now,
      updatedAt: now,
    });
    setSaved(true);
    toast.success(`“${outfit.title}” saved to your looks`);
  };

  const wear = async () => {
    await logWear.mutateAsync(outfit.itemIds);
    toast.success("Logged as worn today", { description: "Wear counts and cost-per-wear updated." });
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={cn("glass overflow-hidden rounded-4xl p-4 sm:p-5", className)}
    >
      <div className={cn("grid gap-5", !compact && "md:grid-cols-[1.05fr_1fr]")}>
        <OutfitCollage items={pieces} />
        <div className="flex flex-col">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow">{OCCASION_LABEL[outfit.occasion]}{outfit.style ? ` · ${STYLE_LABEL[outfit.style]}` : ""}</p>
              <h3 className="mt-1 font-display text-3xl font-semibold leading-tight">{outfit.title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{paletteStory(pieces)}</p>
            </div>
            <ScoreRing score={outfit.score} />
          </div>

          <ul className="mt-4 space-y-1.5">
            {outfit.reasons.slice(0, compact ? 3 : 5).map((r) => (
              <li key={r} className="flex items-start gap-2 text-sm text-ink-soft">
                <Check className="mt-0.5 size-4 shrink-0 text-emerald-deep" aria-hidden />
                {r}
              </li>
            ))}
          </ul>
          {outfit.missing.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {outfit.missing.map((m) => (
                <Badge key={m} tone="royal">+ {m}</Badge>
              ))}
            </div>
          )}

          {!compact && (
            <>
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="mt-4 inline-flex items-center gap-1 self-start text-xs font-semibold text-ink-soft hover:text-ink"
                aria-expanded={open}
              >
                Score breakdown <ChevronDown className={cn("size-3.5 transition", open && "rotate-180")} />
              </button>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="pt-3">
                      <ScoreBreakdownBars breakdown={outfit.breakdown} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {pieces.map((p) => (
                  <li key={p.id}>
                    <Link href={`/wardrobe/${p.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1 text-xs text-ink-soft transition hover:bg-white hover:text-ink">
                      <span className="size-2.5 rounded-full ring-1 ring-ink/10" style={{ background: p.primaryColor }} />
                      {p.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            <Button size="sm" onClick={save} disabled={saved} loading={saveOutfit.isPending}>
              {saved ? <Check /> : <Bookmark />} {saved ? "Saved" : "Save look"}
            </Button>
            <Button size="sm" variant="outline" onClick={wear} loading={logWear.isPending}>
              <Shirt /> Wear today
            </Button>
            <Button size="sm" variant="ghost" onClick={() => router.push(`/try-on?items=${outfit.itemIds.join(",")}&occasion=${outfit.occasion}`)}>
              <PersonStanding /> Try on
            </Button>
            <Button size="sm" variant="ghost" onClick={() => router.push(`/outfits/builder?items=${outfit.itemIds.join(",")}&occasion=${outfit.occasion}`)}>
              <Wand2 /> Refine
            </Button>
            {onRegenerate && (
              <Button size="sm" variant="ghost" onClick={onRegenerate}>
                <Sparkles /> Another
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
