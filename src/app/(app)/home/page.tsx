"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CalendarDays, Crown, Plus, ScanFace, Shirt, Sparkles, TrendingUp } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AiThinking, AnimatedNumber, Reveal } from "@/components/fx/effects";
import { GeneratedOutfitCard } from "@/components/outfit/generated-outfit-card";
import { OutfitCollage } from "@/components/outfit/outfit-visuals";
import { ItemCard } from "@/components/garment/item-card";
import { Button } from "@/components/ui/button";
import { Chip, EmptyState, SectionHeader, Skeleton } from "@/components/ui/misc";
import { StreakCard, useToday } from "@/components/streak/streak-card";
import { WeatherCard } from "@/components/weather/weather-card";
import { OCCASIONS } from "@/lib/constants/styles";
import { closetSummary } from "@/lib/engine/intelligence";
import { generateOutfits } from "@/lib/engine/recommend";
import { logRecommendation, useItems, useOutfits, useProfile, useSchedules, useSettings, useWeather } from "@/lib/hooks/queries";
import { useUi } from "@/lib/store/ui";
import type { GeneratedOutfit, Occasion } from "@/lib/types";
import { formatCurrency, greeting, todayISO, uiLocale } from "@/lib/utils";
import { audienceOf, personalContext } from "@/lib/profile/traits";

export default function HomePage() {
  const { data: profile } = useProfile();
  const { data: items, isLoading } = useItems();
  const { data: outfits = [] } = useOutfits();
  const { data: schedules = [] } = useSchedules();
  const { data: settings } = useSettings();
  const { data: weather } = useWeather();
  const openAdd = useUi((s) => s.openAddItem);
  const [occasion, setOccasion] = useState<Occasion>("everyday");
  const [look, setLook] = useState<GeneratedOutfit | null>(null);
  const [thinking, setThinking] = useState(false);

  const compose = useCallback(
    (variety = 0) => {
      if (!items?.length) return;
      setThinking(true);
      // A short beat so the AI animation reads as deliberate.
      setTimeout(() => {
        const [best] = generateOutfits(items, { occasion, ...personalContext(profile), weather, hemisphere: settings?.hemisphere }, { count: 1, variety });
        setLook(best ?? null);
        setThinking(false);
        if (best) void logRecommendation({ kind: occasion === "everyday" ? "ootd" : "occasion", context: { occasion }, itemIds: best.itemIds, score: best.score, reasons: best.reasons });
      }, variety ? 900 : 500);
    },
    [items, occasion, profile, weather, settings?.hemisphere],
  );

  useEffect(() => compose(0), [compose]);

  // Client-side date only: the page is prerendered, so the server's clock/locale would be stale.
  const now = useToday();
  const today = now ?? todayISO();
  const upcoming = useMemo(
    () =>
      schedules
        .filter((s) => s.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 3)
        .map((s) => ({ s, outfit: outfits.find((o) => o.id === s.outfitId) }))
        .filter((x) => x.outfit),
    [schedules, outfits, today],
  );
  const summary = useMemo(() => (items ? closetSummary(items, audienceOf(profile)) : null), [items, profile]);
  const value = items?.reduce((s, i) => s + (i.price ?? 0), 0) ?? 0;
  const firstName = profile?.displayName?.split(" ")[0];

  return (
    <div className="space-y-10">
      <section>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="eyebrow">
          {now ? new Date(`${now}T12:00`).toLocaleDateString(uiLocale(), { weekday: "long", month: "long", day: "numeric" }) : " "}
        </motion.p>
        <h1 className="mt-2 text-4xl font-semibold leading-[1.05] sm:text-6xl">
          {now ? greeting() : "Hello"}
          {firstName ? "," : ""} <span className="text-lux italic">{firstName ?? "darling"}</span>
        </h1>
        <p className="mt-3 max-w-xl text-ink-muted">Your stylist has read the forecast and your closet. Here is what we would wear today.</p>
      </section>

      <section className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <StreakCard />
        <Link href="/rate" className="glass group flex items-center gap-4 rounded-4xl p-5 transition hover:shadow-lift sm:p-6">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-lux-gradient text-white shadow-glow"><ScanFace className="size-7" /></span>
          <span className="min-w-0">
            <span className="eyebrow block">Rate my look</span>
            <span className="mt-1 block font-display text-2xl font-semibold leading-tight">Created a new outfit?</span>
            <span className="mt-0.5 block text-sm text-ink-muted">Snap it — get a score and a few friendly tweaks.</span>
          </span>
        </Link>
      </section>

      {isLoading ? (
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <Skeleton className="h-[460px] rounded-4xl" />
          <Skeleton className="h-[460px] rounded-4xl" />
        </div>
      ) : !items?.length ? (
        <EmptyState
          icon={<Shirt className="size-7" />}
          title="Your closet awaits"
          body="Add your first pieces — or load a curated sample closet from your profile — and RR AI will compose your daily looks."
          action={<Button onClick={openAdd}><Plus /> Add your first piece</Button>}
        />
      ) : (
        <section className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1 scrollbar-none" role="tablist" aria-label="Occasion">
              {OCCASIONS.map((o) => (
                <Chip key={o.key} role="tab" aria-selected={occasion === o.key} active={occasion === o.key} onClick={() => setOccasion(o.key)}>
                  <span aria-hidden>{o.emoji}</span> {o.label}
                </Chip>
              ))}
            </div>
            <AnimatePresence mode="wait">
              {thinking ? (
                <motion.div key="thinking" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="glass grid h-[460px] place-items-center rounded-4xl">
                  <AiThinking />
                </motion.div>
              ) : look ? (
                <GeneratedOutfitCard key={look.id} outfit={look} items={items} onRegenerate={() => compose(0.9)} />
              ) : (
                <EmptyState key="none" title="Almost there" body="Add a top and bottom (or a dress) plus shoes to unlock full outfits." />
              )}
            </AnimatePresence>
          </div>
          <WeatherCard />
        </section>
      )}

      {profile?.wearsHijab && (
        <Reveal>
          <Link href="/hijab" className="group relative block overflow-hidden rounded-4xl shadow-lift">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/inspo/hq-ql.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_30%] transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#062F2A]/90 via-[#0A4F5A]/55 to-transparent" />
            <div className="relative flex min-h-[180px] flex-col justify-center p-7 sm:p-9">
              <p className="flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-aqua"><Crown className="size-4" /> Hijab Studio</p>
              <p className="mt-2 max-w-md font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">Your hijab of the day is ready.</p>
              <p className="mt-1 text-sm text-white/80">Shade-matched to today&apos;s look, with the perfect drape and fabric. →</p>
            </div>
          </Link>
        </Reveal>
      )}

      {items && items.length > 0 && (
        <>
          <Reveal>
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Pieces", value: items.length, fmt: (n: number) => Math.round(n).toString() },
                { label: "Saved looks", value: outfits.length, fmt: (n: number) => Math.round(n).toString() },
                { label: "Closet value", value, fmt: (n: number) => formatCurrency(n, profile?.currency, true) },
                { label: "Total wears", value: items.reduce((s, i) => s + i.wearCount, 0), fmt: (n: number) => Math.round(n).toLocaleString() },
              ].map((s) => (
                <div key={s.label} className="glass rounded-4xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">{s.label}</p>
                  <AnimatedNumber value={s.value} format={s.fmt} className="mt-1 block font-display text-4xl font-semibold" />
                </div>
              ))}
            </section>
          </Reveal>

          <div className="grid gap-5 lg:grid-cols-2">
            <Reveal>
              <section className="glass h-full rounded-4xl p-6">
                <SectionHeader eyebrow="Planner" title="Coming up" action={<Link href="/planner" className="text-sm font-semibold text-emerald-deep hover:underline">Calendar</Link>} />
                {upcoming.length === 0 ? (
                  <p className="text-sm text-ink-muted">Nothing scheduled. Plan the week&apos;s looks in the <Link href="/planner" className="font-semibold text-emerald-deep underline">planner</Link>.</p>
                ) : (
                  <ul className="space-y-3">
                    {upcoming.map(({ s, outfit }) => (
                      <li key={s.id} className="flex items-center gap-4 rounded-3xl bg-white/60 p-2.5 pr-4">
                        <OutfitCollage items={outfit!.itemIds.map((id) => items.find((i) => i.id === id)).filter((x): x is NonNullable<typeof x> => !!x)} className="size-20 shrink-0 rounded-2xl" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-deep">
                            <CalendarDays className="mr-1 inline size-3.5" />
                            {s.date === today ? "Today" : new Date(`${s.date}T12:00`).toLocaleDateString(uiLocale(), { weekday: "short", month: "short", day: "numeric" })}
                          </p>
                          <p className="truncate font-display text-xl font-semibold">{outfit!.name}</p>
                          {s.note && <p className="truncate text-xs text-ink-muted">{s.note}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </Reveal>
            <Reveal delay={0.08}>
              <section className="glass h-full rounded-4xl p-6">
                <SectionHeader eyebrow="Closet intelligence" title="Your stylist noticed" action={<Link href="/insights" className="text-sm font-semibold text-emerald-deep hover:underline">All insights</Link>} />
                <ul className="space-y-3 text-sm">
                  {summary?.missing.slice(0, 2).map((m) => (
                    <li key={m.key} className="flex gap-3 rounded-3xl bg-white/60 p-3.5">
                      <Sparkles className="mt-0.5 size-4 shrink-0 text-royal" />
                      <span><strong className="font-semibold">Missing essential:</strong> {m.label}. <span className="text-ink-muted">{m.why}</span></span>
                    </li>
                  ))}
                  {summary?.unused.slice(0, 1).map((u) => (
                    <li key={u.id} className="flex gap-3 rounded-3xl bg-white/60 p-3.5">
                      <TrendingUp className="mt-0.5 size-4 shrink-0 text-emerald-deep" />
                      <span><strong className="font-semibold">Rediscover</strong> your {u.name} — {u.wearCount === 0 ? "never worn yet" : `worn ${u.wearCount}×`}. <Link href={`/stylist?anchor=${u.id}`} className="font-semibold text-emerald-deep underline">Style it</Link></span>
                    </li>
                  ))}
                  {summary && !summary.missing.length && !summary.unused.length && <li className="text-ink-muted">Your closet is beautifully balanced.</li>}
                </ul>
              </section>
            </Reveal>
          </div>

          <Reveal>
            <section>
              <SectionHeader eyebrow="Favorites" title="Pieces you love" action={<Link href="/wardrobe" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-deep hover:underline">Wardrobe <ArrowRight className="size-4" /></Link>} />
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {(items.filter((i) => i.favorite).length ? items.filter((i) => i.favorite) : items).slice(0, 6).map((i, idx) => (
                  <ItemCard key={i.id} item={i} index={idx} href={`/wardrobe/${i.id}`} />
                ))}
              </div>
            </section>
          </Reveal>
        </>
      )}
    </div>
  );
}
