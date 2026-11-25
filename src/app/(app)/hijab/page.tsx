"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Crown, Plus, Sparkles, Wind } from "lucide-react";
import { useMemo, useState } from "react";
import { Reveal } from "@/components/fx/effects";
import { GarmentArt } from "@/components/garment/garment-art";
import { ItemCard } from "@/components/garment/item-card";
import { ItemVisual } from "@/components/garment/item-visual";
import { Button } from "@/components/ui/button";
import { Chip, EmptyState, SectionHeader } from "@/components/ui/misc";
import { getCategory } from "@/lib/constants/categories";
import { OCCASIONS } from "@/lib/constants/styles";
import { DRAPE_STYLES, drapeFor, fabricFor, isLightShade, rankOwnHijabs, suggestHijabShades } from "@/lib/engine/hijab";
import { generateOutfits, itemSlot } from "@/lib/engine/recommend";
import { useItems, useProfile, useSettings, useWeather } from "@/lib/hooks/queries";
import { useUi } from "@/lib/store/ui";
import type { ClothingItem, Occasion } from "@/lib/types";
import { cn } from "@/lib/utils";
import { personalContext } from "@/lib/profile/traits";

export default function HijabStudioPage() {
  const { data: items = [] } = useItems();
  const { data: profile } = useProfile();
  const { data: weather } = useWeather();
  const { data: settings } = useSettings();
  const openAdd = useUi((s) => s.openAddItem);
  const [occasion, setOccasion] = useState<Occasion>("everyday");
  const [matchId, setMatchId] = useState<string | null>(null);
  const [drapeKey, setDrapeKey] = useState<string | null>(null);

  const hijabs = items.filter((i) => itemSlot(i) === "hijab");
  const garments = items.filter((i) => ["top", "outer", "dress", "bottom"].includes(getCategory(i.category).slot));

  const today = useMemo(() => {
    if (!items.length) return null;
    const [look] = generateOutfits(items, { occasion, ...personalContext(profile), modest: true, hijab: true, weather, hemisphere: settings?.hemisphere }, { count: 1 });
    if (!look) return null;
    const pieces = look.itemIds.map((id) => items.find((i) => i.id === id)).filter((x): x is ClothingItem => !!x);
    const hijab = pieces.find((i) => itemSlot(i) === "hijab") ?? null;
    const colors = pieces.filter((i) => itemSlot(i) !== "hijab").map((i) => i.primaryColor);
    return { look, pieces, hijab, shades: suggestHijabShades(colors, 4, profile?.traits?.undertone) };
  }, [items, occasion, profile, weather, settings?.hemisphere]);

  const matchItem = garments.find((g) => g.id === matchId) ?? null;
  const matchShades = useMemo(() => (matchItem ? suggestHijabShades(matchItem.colors.length ? matchItem.colors : [matchItem.primaryColor], 8, profile?.traits?.undertone) : []), [matchItem, profile?.traits?.undertone]);
  const matchOwn = useMemo(() => (matchItem ? rankOwnHijabs(hijabs, [matchItem.primaryColor]).slice(0, 4) : []), [matchItem, hijabs]);
  const drape = drapeKey ? DRAPE_STYLES.find((d) => d.key === drapeKey)! : drapeFor(occasion);
  const fabric = fabricFor(weather?.feelsLikeC);

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[2.5rem] shadow-lift">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/inspo/hq-hero.jpg" onError={(e) => ((e.currentTarget.src = "/images/inspo/hj-3.jpg"))} alt="A hijabi woman in an elegant look" className="absolute inset-0 h-full w-full object-cover object-[50%_20%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#062F2A]/90 via-[#0A4F5A]/60 to-transparent" />
        <div className="relative max-w-xl p-8 sm:p-12">
          <p className="flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-aqua"><Crown className="size-4" /> Hijab Studio</p>
          <h1 className="mt-3 font-display text-5xl font-semibold leading-[1.02] text-white sm:text-6xl">
            Your hijab,<br /><span className="italic text-aqua">your crown.</span>
          </h1>
          <p className="mt-4 max-w-md text-white/85">
            {profile?.displayName ? `${profile.displayName.split(" ")[0]}, every` : "Every"} trend, every occasion, every color — styled around the piece that makes your look unmistakably yours.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button onClick={() => openAdd("hijabs")}><Plus /> Add a hijab</Button>
            <Button asChild variant="glass"><Link href="/stylist">Ask the stylist</Link></Button>
          </div>
        </div>
      </section>

      {/* Hijab of the day */}
      <Reveal>
        <section>
          <SectionHeader eyebrow="Today" title="Hijab of the day" />
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {OCCASIONS.map((o) => <Chip key={o.key} active={occasion === o.key} onClick={() => { setOccasion(o.key); setDrapeKey(null); }}>{o.label}</Chip>)}
          </div>
          {!today ? (
            <EmptyState icon={<Crown className="size-7" />} title="Let's build your first look" body="Add a few pieces and your hijabs — I'll match the perfect shade and drape every morning." action={<Button onClick={() => openAdd("hijabs")}><Plus /> Add a hijab</Button>} />
          ) : (
            <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
              <div className="glass rounded-4xl p-5">
                <div className="flex items-start gap-4">
                  {today.hijab ? (
                    <ItemVisual item={today.hijab} className="size-28 shrink-0 rounded-3xl shadow-pearl" />
                  ) : (
                    <div className="grid size-28 shrink-0 place-items-center rounded-3xl bg-white shadow-pearl" style={{ background: today.shades[0]?.shade.hex }}>
                      <GarmentArt category="hijabs" color={today.shades[0]?.shade.hex ?? "#F4F0E8"} backdrop={false} className="p-3" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="eyebrow">{today.look.title}</p>
                    <h3 className="mt-1 font-display text-3xl font-semibold leading-tight">{today.hijab ? today.hijab.name : `${today.shades[0]?.shade.name} hijab`}</h3>
                    <p className="mt-1 text-sm text-ink-muted">{today.hijab ? "From your hijab drawer — tone-matched to today's look." : "Suggested shade — add one like it to your drawer."}</p>
                    <p className="mt-2 text-sm"><span className="font-semibold">Drape:</span> {drape.name} · <span className="font-semibold">Fabric:</span> {fabric.fabric}</p>
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {today.pieces.filter((p) => itemSlot(p) !== "hijab").slice(0, 6).map((p) => (
                    <Link key={p.id} href={`/wardrobe/${p.id}`}><ItemVisual item={p} className="aspect-[4/5] rounded-2xl" /></Link>
                  ))}
                </div>
                <ul className="mt-4 space-y-1">
                  {today.look.reasons.slice(0, 3).map((r) => <li key={r} className="flex gap-2 text-sm text-ink-soft"><Check className="mt-0.5 size-4 text-emerald-deep" /> {r}</li>)}
                </ul>
                <Button asChild size="sm" variant="outline" className="mt-4"><Link href={`/outfits/builder?items=${today.look.itemIds.join(",")}&occasion=${today.look.occasion}`}>Open in builder</Link></Button>
              </div>
              <div className="glass rounded-4xl p-5">
                <p className="eyebrow">Shades that flatter this look</p>
                <ShadeGrid matches={today.shades} />
                <div className="mt-5 flex gap-3 rounded-3xl bg-ice-soft p-4 text-sm">
                  <Wind className="mt-0.5 size-5 shrink-0 text-royal-deep" />
                  <p><span className="font-semibold">{fabric.fabric} today.</span> <span className="text-ink-muted">{fabric.tip}</span></p>
                </div>
              </div>
            </div>
          )}
        </section>
      </Reveal>

      {/* Drawer */}
      <Reveal>
        <section>
          <SectionHeader eyebrow="Your collection" title="Hijab drawer" action={<Button size="sm" onClick={() => openAdd("hijabs")}><Plus /> Add</Button>} />
          {hijabs.length ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {hijabs.map((h, i) => <ItemCard key={h.id} item={h} index={i} href={`/wardrobe/${h.id}`} />)}
            </div>
          ) : (
            <p className="glass rounded-4xl p-6 text-sm text-ink-muted">Your drawer is waiting. Photograph your hijabs — RR presses and styles each photo and detects its exact shade.</p>
          )}
        </section>
      </Reveal>

      {/* Shade matcher */}
      <Reveal>
        <section className="glass rounded-4xl p-5 sm:p-6">
          <SectionHeader eyebrow="Shade matcher" title="Which hijab goes with this?" />
          <p className="-mt-2 mb-4 text-sm text-ink-muted">Pick any piece — I&apos;ll find the most flattering hijab shades, and the best ones already in your drawer.</p>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
            {garments.map((g) => (
              <button key={g.id} type="button" onClick={() => setMatchId(g.id)} aria-pressed={matchId === g.id} className="w-24 shrink-0 text-left">
                <ItemVisual item={g} className={cn("aspect-[4/5] rounded-2xl transition", matchId === g.id ? "ring-[3px] ring-emerald ring-offset-2" : "opacity-85 hover:opacity-100")} />
                <p className="mt-1 truncate text-[0.65rem] font-semibold text-ink-soft">{g.name}</p>
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            {matchItem ? (
              <motion.div key={matchItem.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
                <div>
                  <p className="mb-2 text-sm font-semibold">Best shades with your {matchItem.name}</p>
                  <ShadeGrid matches={matchShades} />
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold">From your drawer</p>
                  {matchOwn.length ? (
                    <ul className="space-y-2">
                      {matchOwn.map(({ item, score }) => (
                        <li key={item.id} className="flex items-center gap-3 rounded-2xl bg-white/60 p-2 pr-4">
                          <ItemVisual item={item} className="size-12 rounded-xl" />
                          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{item.name}</span>
                          <span className="text-xs font-semibold text-emerald-deep">{score}% match</span>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-sm text-ink-muted">Add hijabs to see matches from your own drawer.</p>}
                </div>
              </motion.div>
            ) : (
              <p className="mt-4 text-sm text-ink-muted">Select a piece above to begin.</p>
            )}
          </AnimatePresence>
        </section>
      </Reveal>

      {/* Drape guide */}
      <Reveal>
        <section>
          <SectionHeader eyebrow="Drape guide" title="Six ways to wear it" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DRAPE_STYLES.map((d, i) => (
              <motion.button
                key={d.key}
                type="button"
                onClick={() => setDrapeKey(d.key)}
                whileHover={{ y: -4 }}
                className={cn("glass rounded-4xl p-5 text-left", drape.key === d.key && "ring-2 ring-emerald")}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-2xl font-semibold">{d.name}</p>
                    <p className="text-xs text-ink-muted">{d.vibe}</p>
                  </div>
                  <div className="size-14 shrink-0"><GarmentArt category="hijabs" color={["#F4F0E8", "#8FA89A", "#B98B55", "#1C2A4A", "#EBC3BE", "#141414"][i]} backdrop={false} /></div>
                </div>
                <p className="mt-3 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-emerald-deep">{d.fabric} · {d.occasions.map((o) => OCCASIONS.find((x) => x.key === o)?.label).join(", ")}</p>
                <ol className="mt-2 list-decimal space-y-0.5 pl-4 text-sm text-ink-soft">
                  {d.steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
              </motion.button>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-[#0B5E55] via-[#0A6F7A] to-[#1A4FCC] p-8 text-center text-white shadow-lift">
          <Sparkles className="mx-auto size-6 text-aqua" />
          <p className="mx-auto mt-3 max-w-2xl font-display text-3xl font-semibold leading-snug text-white sm:text-4xl">
            Modest is not a limit — it&apos;s a <span className="italic text-aqua">signature</span>. Every trend is yours.
          </p>
          <Button asChild variant="glass" className="mt-6"><Link href="/inspo">Explore the Hijabi Edit</Link></Button>
        </section>
      </Reveal>
    </div>
  );
}

function ShadeGrid({ matches }: { matches: ReturnType<typeof suggestHijabShades> }) {
  return (
    <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {matches.map((m, i) => (
        <motion.li key={m.shade.name} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }} className="overflow-hidden rounded-3xl bg-white/70 shadow-pearl">
          <div className="relative h-20" style={{ background: m.shade.hex }}>
            <span className={cn("absolute right-2 top-2 rounded-full px-2 py-0.5 text-[0.65rem] font-bold", isLightShade(m.shade.hex) ? "bg-ink/80 text-white" : "bg-white/85 text-ink")}>{m.score}</span>
          </div>
          <div className="p-2.5">
            <p className="text-sm font-semibold">{m.shade.name}</p>
            <p className="text-[0.68rem] leading-snug text-ink-muted">{m.why}</p>
          </div>
        </motion.li>
      ))}
    </ul>
  );
}
