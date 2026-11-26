"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, Flame, Moon, Palette, Snowflake, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { BarList, Meter } from "@/components/charts/bar-list";
import { AnimatedNumber, Reveal } from "@/components/fx/effects";
import { ItemVisual } from "@/components/garment/item-visual";
import { Card, EmptyState, SectionHeader, Skeleton } from "@/components/ui/misc";
import { closetAnalytics, costPerWear } from "@/lib/engine/analytics";
import { closetSummary } from "@/lib/engine/intelligence";
import { useItems, useOutfits, useProfile } from "@/lib/hooks/queries";
import type { ClothingItem } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";
import { audienceOf } from "@/lib/profile/traits";

export default function InsightsPage() {
  const { data: items = [], isLoading } = useItems();
  const { data: outfits = [] } = useOutfits();
  const { data: profile } = useProfile();
  const cur = profile?.currency ?? "USD";
  const a = useMemo(() => closetAnalytics(items, outfits), [items, outfits]);
  const intel = useMemo(() => closetSummary(items, audienceOf(profile)), [items, profile]);
  const [table, setTable] = useState(false);

  if (isLoading) return <div className="grid gap-4 sm:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-4xl" />)}</div>;
  if (!items.length) return <EmptyState icon={<Sparkles className="size-7" />} title="Insights bloom with data" body="Add pieces and log wears to unlock analytics and closet intelligence." />;

  return (
    <div className="space-y-10">
      <header>
        <p className="eyebrow">Analytics & closet intelligence</p>
        <h1 className="mt-1 text-5xl font-semibold">Insights</h1>
        <p className="mt-1 text-ink-muted">What you own, what you love, and what your wardrobe is quietly asking for.</p>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Closet value", v: a.totalValue, f: (n: number) => formatCurrency(n, cur, true) },
          { label: "Avg cost per wear", v: a.avgCpw ?? 0, f: (n: number) => formatCurrency(n, cur) },
          { label: "Total wears", v: a.totalWears, f: (n: number) => Math.round(n).toLocaleString() },
          { label: "Avg look score", v: a.outfitStats.avgScore ?? 0, f: (n: number) => (a.outfitStats.avgScore == null ? "—" : `${Math.round(n)}`) },
        ].map((s, i) => (
          <Reveal key={s.label} delay={i * 0.05}>
            <div className="glass rounded-4xl p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">{s.label}</p>
              <AnimatedNumber value={s.v} format={s.f} className="mt-1 block font-display text-4xl font-semibold" />
            </div>
          </Reveal>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          <Card className="h-full">
            <SectionHeader eyebrow="Rotation" title="Most worn" action={<button type="button" onClick={() => setTable((v) => !v)} className="text-xs font-semibold text-emerald-deep underline">{table ? "Chart view" : "Table view"}</button>} />
            {table ? (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs uppercase tracking-[0.14em] text-ink-muted"><th className="py-2">Piece</th><th>Wears</th><th>Cost/wear</th></tr></thead>
                <tbody>
                  {a.mostWorn.map((i) => (
                    <tr key={i.id} className="border-t border-ink/5"><td className="py-2 font-semibold">{i.name}</td><td>{i.wearCount}</td><td>{costPerWear(i) == null ? "—" : formatCurrency(costPerWear(i), cur)}</td></tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <BarList ariaLabel="Most worn pieces" data={a.mostWorn.map((i) => ({ label: i.name, value: i.wearCount, display: `${i.wearCount}×`, hint: costPerWear(i) == null ? undefined : `${formatCurrency(costPerWear(i), cur)} per wear` }))} />
            )}
          </Card>
        </Reveal>
        <Reveal delay={0.06}>
          <Card className="h-full">
            <SectionHeader eyebrow="Utilization" title="Worn at least once" />
            <Meter value={a.utilization} label={`${items.filter((i) => i.wearCount > 0).length} of ${items.length} pieces`} />
            <p className="mt-4 text-sm text-ink-muted">Wardrobes feel richest above 80%. Rotate the pieces below to raise yours.</p>
          </Card>
        </Reveal>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Reveal>
          <Card className="h-full">
            <SectionHeader eyebrow="Palette" title="Favorite colors" />
            <BarList ariaLabel="Favorite colors by number of pieces" data={a.favoriteColors.map((c) => ({ label: c.name, value: c.count, display: `${c.count} pieces`, swatch: c.hex, hint: `${c.wears} total wears` }))} />
          </Card>
        </Reveal>
        <Reveal delay={0.05}>
          <Card className="h-full">
            <SectionHeader eyebrow="Labels" title="Favorite brands" />
            {a.favoriteBrands.length ? (
              <BarList ariaLabel="Brands by number of pieces" data={a.favoriteBrands.map((b) => ({ label: b.brand, value: b.count, display: `${b.count}`, hint: `${formatCurrency(b.value, cur, true)} · ${b.wears} wears` }))} />
            ) : <p className="text-sm text-ink-muted">Add brands to your pieces to see this.</p>}
          </Card>
        </Reveal>
        <Reveal delay={0.1}>
          <Card className="h-full">
            <SectionHeader eyebrow="Composition" title="By category" />
            <BarList ariaLabel="Pieces by category" data={a.groups.map((g) => ({ label: g.label, value: g.count, display: `${g.count}`, hint: `${formatCurrency(g.value, cur, true)} value` }))} />
          </Card>
        </Reveal>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Reveal>
          <Card>
            <SectionHeader eyebrow="Best investments" title="Lowest cost per wear" />
            <ItemRow items={a.bestValue} meta={(i) => `${formatCurrency(costPerWear(i), cur)} / wear`} />
          </Card>
        </Reveal>
        <Reveal delay={0.05}>
          <Card>
            <SectionHeader eyebrow="Looks" title="Outfit statistics" />
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Saved looks" value={a.outfitStats.total} />
              <Stat label="Favorites" value={a.outfitStats.favorites} />
            </div>
            {a.outfitStats.byOccasion.length > 0 && (
              <div className="mt-5"><BarList ariaLabel="Looks by occasion" data={a.outfitStats.byOccasion.map((o) => ({ label: o.label, value: o.count }))} /></div>
            )}
            {a.outfitStats.mostStyled.length > 0 && (
              <p className="mt-4 text-sm text-ink-muted">Most-styled piece: <strong className="text-ink">{a.outfitStats.mostStyled[0].item.name}</strong> ({a.outfitStats.mostStyled[0].uses} looks)</p>
            )}
          </Card>
        </Reveal>
      </div>

      <section>
        <SectionHeader eyebrow="Closet intelligence" title="What your wardrobe needs" />
        <div className="grid gap-5 lg:grid-cols-2">
          <Reveal>
            <Card>
              <h3 className="flex items-center gap-2 font-display text-2xl font-semibold"><Sparkles className="size-5 text-royal" /> Essentials</h3>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {intel.essentials.map((e) => (
                  <li key={e.key} className={cn("flex items-start gap-2 rounded-2xl p-3 text-sm", e.owned ? "bg-white/50" : "bg-ice")}>
                    {e.owned ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-deep" aria-label="Owned" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0 text-royal-deep" aria-label="Missing" />}
                    <span><span className="font-semibold">{e.label}</span>{!e.owned && <span className="block text-xs text-ink-muted">{e.why}</span>}</span>
                  </li>
                ))}
              </ul>
              {intel.essentials.some((e) => !e.owned) && (
                <Link href="/wishlist" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-deep hover:underline">Save what's missing to your wishlist →</Link>
              )}
            </Card>
          </Reveal>
          <Reveal delay={0.05}>
            <Card>
              <h3 className="flex items-center gap-2 font-display text-2xl font-semibold"><Palette className="size-5 text-emerald-deep" /> Color & seasonal gaps</h3>
              <ul className="mt-4 space-y-2">
                {intel.colorGaps.map((g) => (
                  <li key={g.label} className="rounded-2xl bg-white/60 p-3 text-sm"><span className="font-semibold">{g.label}.</span> <span className="text-ink-muted">{g.suggestion}</span></li>
                ))}
                {!intel.colorGaps.length && <li className="text-sm text-ink-muted">Your palette is beautifully balanced.</li>}
              </ul>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {intel.seasonal.map((s) => (
                  <div key={s.season} className={cn("rounded-2xl p-3 text-center", s.gap ? "bg-ice" : "bg-white/60")} title={s.gap}>
                    {s.season === "winter" ? <Snowflake className="mx-auto size-4 text-royal-deep" /> : s.season === "summer" ? <Flame className="mx-auto size-4 text-emerald-deep" /> : <Moon className="mx-auto size-4 text-teal-deep" />}
                    <p className="mt-1 text-xs font-semibold capitalize">{s.season}</p>
                    <p className="font-display text-2xl font-semibold">{s.count}</p>
                    <p className="text-[0.65rem] text-ink-muted">{s.gap ? "Gap found" : "Covered"}</p>
                  </div>
                ))}
              </div>
              {intel.seasonal.filter((s) => s.gap).map((s) => <p key={s.season} className="mt-2 text-xs text-ink-muted"><span className="font-semibold capitalize text-ink">{s.season}:</span> {s.gap}</p>)}
            </Card>
          </Reveal>
          <Reveal>
            <Card>
              <h3 className="font-display text-2xl font-semibold">On heavy rotation</h3>
              <p className="mt-1 text-sm text-ink-muted">Loved — but consider giving these a rest.</p>
              <div className="mt-4"><ItemRow items={intel.overused.slice(0, 5)} meta={(i) => `${i.wearCount}×`} empty="No over-reliance detected." /></div>
            </Card>
          </Reveal>
          <Reveal delay={0.05}>
            <Card>
              <h3 className="font-display text-2xl font-semibold">Waiting for their moment</h3>
              <p className="mt-1 text-sm text-ink-muted">Unworn or untouched for 90+ days.</p>
              <div className="mt-4"><ItemRow items={intel.unused.slice(0, 5)} meta={(i) => (i.wearCount ? `${i.wearCount}× worn` : "Never worn")} link={(i) => `/stylist?anchor=${i.id}`} empty="Every piece is in rotation." /></div>
            </Card>
          </Reveal>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-3xl bg-white/60 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">{label}</p>
      <AnimatedNumber value={value} className="font-display text-3xl font-semibold" />
    </div>
  );
}

function ItemRow({ items, meta, link, empty = "Nothing here yet." }: { items: ClothingItem[]; meta: (i: ClothingItem) => string; link?: (i: ClothingItem) => string; empty?: string }) {
  if (!items.length) return <p className="text-sm text-ink-muted">{empty}</p>;
  return (
    <ul className="space-y-2">
      {items.map((i) => (
        <li key={i.id}>
          <Link href={link ? link(i) : `/wardrobe/${i.id}`} className="flex items-center gap-3 rounded-2xl bg-white/50 p-2 pr-4 transition hover:bg-white">
            <ItemVisual item={i} className="size-12 shrink-0 rounded-xl" />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{i.name}</span>
            <span className="text-xs font-semibold text-ink-muted">{meta(i)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
