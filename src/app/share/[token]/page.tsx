import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo, Orbs } from "@/components/fx/effects";
import { GarmentArt } from "@/components/garment/garment-art";
import { Button } from "@/components/ui/button";
import type { SharedOutfitPayload } from "@/lib/data/repo";
import { OCCASION_LABEL, STYLE_LABEL } from "@/lib/constants/styles";
import { colorName } from "@/lib/engine/color";
import { getSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Occasion, Pattern, StyleType } from "@/lib/types";
import { decodeShare } from "@/lib/utils";

type SharedRow = { name: string; occasion: string | null; style: string | null; score: number | null; items: { name: string; category: string; group: string; color: string; pattern: string; brand: string | null; image: string | null }[] };

async function load(token: string): Promise<SharedOutfitPayload | null> {
  if (token.startsWith("s_")) {
    if (!isSupabaseConfigured) return null;
    const sb = await getSupabaseServer();
    const { data } = await sb.rpc("get_shared_outfit", { token });
    const row = data as SharedRow | null;
    if (!row) return null;
    return { n: row.name, o: row.occasion, s: row.score, st: row.style, i: row.items.map((x) => ({ n: x.name, c: x.category, g: x.group, h: x.color, p: x.pattern, b: x.brand, img: x.image })) };
  }
  return decodeShare<SharedOutfitPayload>(token);
}

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const data = await load((await params).token);
  return { title: data ? `${data.n} — a look` : "Shared look", robots: { index: false } };
}

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const data = await load((await params).token);
  if (!data || !Array.isArray(data.i)) notFound();

  return (
    <div className="min-h-dvh px-5 py-8">
      <Orbs />
      <div className="mx-auto max-w-3xl">
        <Link href="/" aria-label="RR Closet"><Logo /></Link>
        <main id="main" className="glass-strong mt-8 rounded-[2.5rem] p-6 sm:p-10">
          <p className="eyebrow">
            {data.o ? OCCASION_LABEL[data.o as Occasion] ?? data.o : "A look"}
            {data.st ? ` · ${STYLE_LABEL[data.st as StyleType] ?? data.st}` : ""}
          </p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <h1 className="text-5xl font-semibold sm:text-6xl">{data.n}</h1>
            {data.s != null && (
              <p className="rounded-full bg-ink px-4 py-2 font-display text-2xl font-semibold text-white">{data.s}<span className="text-sm text-white/70">/100</span></p>
            )}
          </div>
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {data.i.slice(0, 14).map((it, i) => (
              <li key={i} className="rounded-3xl bg-white/70 p-2 shadow-pearl">
                <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-gradient-to-br from-white to-ice-soft">
                  {it.img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.img} alt={it.n} className="h-full w-full object-cover" />
                  ) : (
                    <GarmentArt category={it.c} color={it.h} pattern={it.p as Pattern} className="p-[8%]" />
                  )}
                </div>
                <p className="mt-2 truncate px-1 text-sm font-semibold">{it.n}</p>
                <p className="truncate px-1 text-xs text-ink-muted">{[colorName(it.h), it.b].filter(Boolean).join(" · ")}</p>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-ink/5 pt-6">
            <p className="text-sm text-ink-muted">Styled with RR Closet — your personal AI luxury stylist.</p>
            <Button asChild><Link href="/signup">Create your closet</Link></Button>
          </div>
        </main>
      </div>
    </div>
  );
}
