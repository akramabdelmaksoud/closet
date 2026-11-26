"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, Camera, Download, RefreshCw, ShieldCheck, Sparkles, UserRound, Wand2, X } from "lucide-react";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AvatarFigure } from "@/components/avatar/avatar-figure";
import { useMyAvatar } from "@/components/avatar/controls";
import { AiThinking, LuxuryLoader } from "@/components/fx/effects";
import { ItemVisual } from "@/components/garment/item-visual";
import { Button } from "@/components/ui/button";
import { Chip, EmptyState } from "@/components/ui/misc";
import { describeAvatar } from "@/lib/avatar/model";
import { PAID_AI } from "@/lib/ai/flags";
import { getCategory } from "@/lib/constants/categories";
import { OCCASIONS } from "@/lib/constants/styles";
import { colorName } from "@/lib/engine/color";
import { isHijabFriendly } from "@/lib/engine/modesty";
import { isInLaundry } from "@/lib/items/status";
import { generateOutfits, scoreOutfit, sortBySlot } from "@/lib/engine/recommend";
import { urlToDataUrl, type PressFailure } from "@/lib/image/studio";
import { useItems, useOutfits, useProfile, useSaveOutfit, useSettings, useWeather } from "@/lib/hooks/queries";
import { WOMEN_ONLY_CATEGORIES, describeForStylist, personalContext } from "@/lib/profile/traits";
import type { ClothingItem, Occasion, Slot } from "@/lib/types";
import { cn, uiLocale, uid } from "@/lib/utils";

type Source = "suggested" | "saved" | "mix";

const TRY_ON_FAILURE: Record<PressFailure, string> = {
  "no-key": "AI photo try-on isn't set up yet (no OpenAI key). Your avatar try-on still works.",
  quota: "AI photo try-on is paused: the OpenAI account has run out of credits. Your avatar try-on still works.",
  "rate-limit": "The AI is busy right now — try again in a minute.",
  timeout: "That took too long — please try again.",
  rejected: "The AI couldn't use that photo. Try a clear, full-length photo of just you.",
  error: "Something went wrong — please try again.",
  offline: "You're offline — the AI photo try-on needs a connection.",
};

/** Slots where only one piece can be worn at a time. */
const SINGLE: Slot[] = ["hijab", "outer", "top", "dress", "bottom", "shoes", "bag", "belt", "eyewear", "scarf", "watch"];
const MIX_ROWS: { slot: Slot; label: string }[] = [
  { slot: "hijab", label: "Hijab" },
  { slot: "outer", label: "Layer" },
  { slot: "top", label: "Top" },
  { slot: "dress", label: "Dress" },
  { slot: "bottom", label: "Bottom" },
  { slot: "shoes", label: "Shoes" },
  { slot: "bag", label: "Bag" },
  { slot: "jewelry", label: "Jewelry" },
  { slot: "belt", label: "Belt" },
  { slot: "eyewear", label: "Eyewear" },
];

export default function TryOnPage() {
  return (
    <Suspense fallback={<div className="grid min-h-[50dvh] place-items-center"><LuxuryLoader /></div>}>
      <TryOn />
    </Suspense>
  );
}

function TryOn() {
  const params = useSearchParams();
  const { avatar, isNew, isLoading, audience } = useMyAvatar();
  const { data: profile } = useProfile();
  const { data: items = [] } = useItems();
  const { data: outfits = [] } = useOutfits();
  const { data: weather } = useWeather();
  const { data: settings } = useSettings();
  const saveOutfit = useSaveOutfit();
  const [source, setSource] = useState<Source>(params.get("items") ? "mix" : "suggested");
  const [occasion, setOccasion] = useState<Occasion>((params.get("occasion") as Occasion) || "everyday");
  const [wearing, setWearing] = useState<string[]>(() => params.get("items")?.split(",").filter(Boolean) ?? []);
  const [seed, setSeed] = useState(0);
  const [photo, setPhoto] = useState<{ busy: boolean; image?: string | null; reason?: PressFailure } | null>(null);

  const ctx = useMemo(() => ({ occasion, ...personalContext(profile), weather, hemisphere: settings?.hemisphere }), [occasion, profile, weather, settings?.hemisphere]);
  // Only pieces this person would ever be offered (hijab-checked / menswear / …).
  const allowed = useMemo(
    () => items.filter((i) => !isInLaundry(i) && (!ctx.modest || isHijabFriendly(i)) && (ctx.gender !== "male" || !WOMEN_ONLY_CATEGORIES.has(i.category))),
    [items, ctx.modest, ctx.gender],
  );
  const suggestions = useMemo(() => generateOutfits(allowed, ctx, { count: 4, variety: seed ? 0.8 : 0 }), [allowed, ctx, seed]);

  useEffect(() => {
    if (!wearing.length && suggestions[0] && !params.get("items")) setWearing(suggestions[0].itemIds);
  }, [suggestions, wearing.length, params]);

  const pieces = useMemo(() => sortBySlot(wearing.map((id) => items.find((i) => i.id === id)).filter((x): x is ClothingItem => !!x)), [wearing, items]);
  const score = useMemo(() => (pieces.length ? scoreOutfit(pieces, ctx) : null), [pieces, ctx]);

  if (isLoading || !avatar) return <div className="grid min-h-[50dvh] place-items-center"><LuxuryLoader label="Dressing your avatar" /></div>;

  const toggle = (item: ClothingItem) => {
    const slot = getCategory(item.category).slot;
    setWearing((cur) => {
      if (cur.includes(item.id)) return cur.filter((x) => x !== item.id);
      let next = cur.filter((id) => {
        const other = items.find((i) => i.id === id);
        if (!other) return false;
        const s = getCategory(other.category).slot;
        if (SINGLE.includes(slot) && s === slot) return false;
        // A dress replaces a top + bottom (trousers may stay under a dress for modest looks).
        if (slot === "dress" && s === "top") return false;
        if (slot === "top" && s === "dress") return false;
        return true;
      });
      next = [...next, item.id];
      return next;
    });
    setPhoto(null);
  };

  const saveLook = async () => {
    if (!pieces.length) return;
    const now = new Date().toISOString();
    await saveOutfit.mutateAsync({ id: uid(), name: `Try-on ${new Date().toLocaleDateString(uiLocale(), { month: "short", day: "numeric" })}`, itemIds: pieces.map((p) => p.id), occasion, style: null, score: score?.score ?? null, favorite: false, createdAt: now, updatedAt: now });
    toast.success("Saved to your looks");
  };

  const aiTryOn = async () => {
    if (!avatar.photoUrl) return;
    setPhoto({ busy: true });
    try {
      const person = await urlToDataUrl(avatar.photoUrl);
      const withPhotos = pieces.filter((p) => p.images[0] && ["outer", "top", "dress", "bottom", "hijab", "shoes"].includes(getCategory(p.category).slot)).slice(0, 4);
      const garments = await Promise.all(withPhotos.map((p) => urlToDataUrl(p.images[0]).catch(() => null)));
      const res = await fetch("/api/stylist/try-on", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(65_000),
        body: JSON.stringify({
          person,
          garments: garments.filter(Boolean),
          pieces: pieces.map((p) => `${p.name} (${colorName(p.primaryColor).toLowerCase()} ${getCategory(p.category).label.replace(/s$/, "").toLowerCase()})`),
          audience,
          about: [describeAvatar(avatar), describeForStylist(profile?.traits)].filter(Boolean).join(". ").slice(0, 600),
        }),
      }).then((r) => r.json());
      setPhoto({ busy: false, image: res.image ?? null, reason: res.reason });
    } catch {
      setPhoto({ busy: false, image: null, reason: "error" });
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Virtual try-on</p>
          <h1 className="mt-1 text-4xl font-semibold sm:text-5xl">Try it <span className="text-lux italic">on</span></h1>
          <p className="mt-1 max-w-xl text-ink-muted">See your pieces on your own avatar before you get dressed — mix, match and save the looks you love.</p>
        </div>
        <Button variant="outline" asChild><Link href="/avatar"><UserRound /> {isNew ? "Create my avatar" : "Edit my avatar"}</Link></Button>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        {/* Avatar */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="glass relative overflow-hidden rounded-4xl p-3">
            {score && (
              <div className="absolute left-4 top-4 z-10 rounded-2xl bg-white/85 px-3 py-2 shadow-pearl backdrop-blur">
                <p className="font-display text-2xl font-semibold leading-none">{score.score}<span className="text-xs text-ink-muted">/100</span></p>
                <p className="text-[0.6rem] font-semibold uppercase tracking-wider text-ink-muted">Outfit score</p>
              </div>
            )}
            <AnimatePresence mode="wait">
              <motion.div key={wearing.join("|")} initial={{ opacity: 0.4, scale: 0.99 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }}>
                <AvatarFigure avatar={avatar} items={pieces} className="mx-auto h-[58dvh] max-h-[640px] w-full" />
              </motion.div>
            </AnimatePresence>
          </div>
          {score && (
            <div className="mt-3 space-y-1.5">
              {score.reasons.slice(0, 3).map((r) => <p key={r} className="flex gap-1.5 text-xs text-ink-soft"><Sparkles className="mt-0.5 size-3.5 shrink-0 text-emerald" /> {r}</p>)}
              {score.missing.slice(0, 2).map((m) => <p key={m} className="flex gap-1.5 text-xs text-ink-muted"><ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-royal" /> {m}</p>)}
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" onClick={saveLook} disabled={!pieces.length} loading={saveOutfit.isPending}><Bookmark /> Save look</Button>
            {!PAID_AI ? null : avatar.photoUrl ? (
              <Button size="sm" variant="outline" onClick={aiTryOn} disabled={!pieces.length || photo?.busy}><Wand2 /> AI photo try-on</Button>
            ) : (
              <Button size="sm" variant="outline" asChild><Link href="/avatar"><Camera /> Add a photo for AI try-on</Link></Button>
            )}
            {pieces.length > 0 && <Button size="sm" variant="ghost" onClick={() => setWearing([])}><X /> Clear</Button>}
          </div>
        </div>

        {/* Outfit picker */}
        <div className="space-y-4">
          <div className="inline-flex rounded-full bg-white/70 p-1 shadow-pearl" role="tablist">
            {([["suggested", "Suggested"], ["saved", "My looks"], ["mix", "Mix & match"]] as [Source, string][]).map(([k, label]) => (
              <button key={k} role="tab" aria-selected={source === k} onClick={() => setSource(k)} className={cn("rounded-full px-4 py-2 text-sm font-semibold", source === k ? "bg-ink text-white" : "text-ink-soft")}>{label}</button>
            ))}
          </div>

          {!items.length ? (
            <EmptyState title="Your closet is empty" body="Add a few pieces and you'll be able to try them on your avatar." />
          ) : source === "suggested" ? (
            <div className="glass rounded-4xl p-5">
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {OCCASIONS.map((o) => <Chip key={o.key} active={occasion === o.key} onClick={() => setOccasion(o.key)}><span aria-hidden>{o.emoji}</span> {o.label}</Chip>)}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {suggestions.map((s) => {
                  const on = s.itemIds.join() === wearing.join() || (s.itemIds.length === wearing.length && s.itemIds.every((id) => wearing.includes(id)));
                  const look = s.itemIds.map((id) => items.find((i) => i.id === id)).filter((x): x is ClothingItem => !!x);
                  return (
                    <button key={s.id + seed} type="button" onClick={() => { setWearing(s.itemIds); setPhoto(null); }} aria-pressed={on} className={cn("flex items-center gap-3 rounded-3xl p-3 text-left transition", on ? "bg-ink text-white shadow-lift" : "bg-white/70 hover:bg-white")}>
                      <AvatarFigure avatar={avatar} items={look} className="h-28 w-16 shrink-0" />
                      <span className="min-w-0">
                        <span className="block font-display text-lg font-semibold leading-tight">{s.title}</span>
                        <span className={cn("block text-xs", on ? "text-white/70" : "text-ink-muted")}>{s.score}/100 · {look.length} pieces</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {!suggestions.length && <p className="mt-3 text-sm text-ink-muted">Add a top and bottom (or a dress) plus shoes to unlock suggested looks.</p>}
              <Button size="sm" variant="ghost" className="mt-3" onClick={() => setSeed((n) => n + 1)}><RefreshCw /> More ideas</Button>
            </div>
          ) : source === "saved" ? (
            <div className="glass rounded-4xl p-5">
              {outfits.length ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {outfits.map((o) => {
                    const look = o.itemIds.map((id) => items.find((i) => i.id === id)).filter((x): x is ClothingItem => !!x);
                    const blocked = ctx.modest && look.some((i) => !isHijabFriendly(i));
                    return (
                      <button key={o.id} type="button" onClick={() => { setWearing(look.map((i) => i.id)); setPhoto(null); }} className="flex items-center gap-3 rounded-3xl bg-white/70 p-3 text-left hover:bg-white">
                        <AvatarFigure avatar={avatar} items={look} className="h-28 w-16 shrink-0" />
                        <span className="min-w-0">
                          <span className="block font-display text-lg font-semibold leading-tight">{o.name}</span>
                          <span className="block text-xs text-ink-muted">{o.score ? `${o.score}/100 · ` : ""}{look.length} pieces{blocked ? " · needs a modest swap" : ""}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-ink-muted">No saved looks yet — build one in Mix &amp; match and tap “Save look”.</p>
              )}
            </div>
          ) : (
            <div className="glass space-y-4 rounded-4xl p-5">
              {MIX_ROWS.filter((r) => (r.slot !== "hijab" || audience === "hijab") && (r.slot !== "dress" || ctx.gender !== "male")).map((row) => {
                const list = allowed.filter((i) => getCategory(i.category).slot === row.slot);
                if (!list.length) return null;
                return (
                  <div key={row.slot}>
                    <p className="eyebrow">{row.label}</p>
                    <div className="mt-2 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                      {list.map((i) => {
                        const on = wearing.includes(i.id);
                        return (
                          <button key={i.id} type="button" onClick={() => toggle(i)} aria-pressed={on} title={i.name} className={cn("w-20 shrink-0 rounded-2xl p-1 text-left transition", on ? "bg-ink shadow-lift" : "bg-white/70 hover:bg-white")}>
                            <ItemVisual item={i} className="aspect-square rounded-xl" />
                            <span className={cn("mt-1 block truncate px-0.5 text-[0.62rem] font-semibold", on ? "text-white" : "text-ink-soft")}>{i.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              {ctx.modest && <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-ink"><ShieldCheck className="size-3.5" /> Only {audience === "hijab" ? "hijab" : "modesty"}-checked pieces are shown</p>}
            </div>
          )}
        </div>
      </div>

      {/* AI photo try-on result */}
      <AnimatePresence>
        {photo && (
          <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-ink/40 p-4 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !photo.busy && setPhoto(null)}>
            <motion.div className="glass-strong w-full max-w-md rounded-4xl p-5" initial={{ y: 20 }} animate={{ y: 0 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="AI photo try-on">
              {photo.busy ? (
                <div className="grid h-80 place-items-center"><AiThinking messages={["Reading your photo", "Fitting each piece", "Pressing the fabric", "Setting the light", "Almost ready — up to a minute"]} /></div>
              ) : photo.image ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.image} alt="You wearing this look" className="max-h-[65dvh] w-full rounded-3xl object-contain" />
                  <p className="mt-2 text-xs text-ink-muted">Not saved anywhere — download it if you love it.</p>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" asChild><a href={photo.image} download="rr-closet-try-on.png"><Download /> Download</a></Button>
                    <Button size="sm" variant="ghost" onClick={() => setPhoto(null)}>Close</Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="font-display text-2xl font-semibold">Photo try-on unavailable</p>
                  <p className="mt-2 text-sm text-ink-muted">{TRY_ON_FAILURE[photo.reason ?? "error"]}</p>
                  <Button size="sm" variant="ghost" className="mt-3" onClick={() => setPhoto(null)}>Close</Button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
