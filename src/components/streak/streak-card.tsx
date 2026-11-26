"use client";

import Link from "next/link";
import { Camera, Check, Flame } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useDailyLooks } from "@/lib/hooks/queries";
import { lastDays, streakStats } from "@/lib/engine/streak";
import { cn, todayISO, uiLocale } from "@/lib/utils";

/**
 * The user's local date, computed in the browser only (pages are prerendered, so the server's
 * date would be wrong). Re-checks every minute so the streak rolls over at midnight.
 */
export function useToday(): string | null {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    setToday(todayISO());
    const t = setInterval(() => setToday(todayISO()), 60_000);
    return () => clearInterval(t);
  }, []);
  return today;
}

/** Compact Daily Look streak — used on Home and Profile. */
export function StreakCard({ className }: { className?: string }) {
  const { data: looks = [], isLoading: loadingLooks } = useDailyLooks();
  const now = useToday();
  const today = now ?? "";
  const isLoading = loadingLooks || !now;
  const stats = useMemo(() => streakStats(looks.map((l) => l.date), today), [looks, today]);
  const week = useMemo(() => (now ? lastDays(7, now) : []), [now]);
  const byDate = useMemo(() => new Map(looks.map((l) => [l.date, l])), [looks]);

  return (
    <Link href="/streak" className={cn("glass group block rounded-4xl p-5 transition hover:shadow-lift sm:p-6", className)}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className={cn("grid size-14 shrink-0 place-items-center rounded-2xl", stats.current ? "bg-gradient-to-br from-[#FFB547] to-[#FF5E62] text-white shadow-glow" : "bg-aqua/40 text-emerald-ink")}>
            <Flame className="size-7" />
          </span>
          <div className="min-w-0">
            <p className="eyebrow">Daily Look</p>
            <p className="font-display text-3xl font-semibold leading-none">
              {isLoading ? "–" : stats.current} <span className="text-lg text-ink-muted">day{stats.current === 1 ? "" : "s"}</span>
            </p>
          </div>
        </div>
        {stats.doneToday ? (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-aqua/40 px-3 py-1.5 text-xs font-semibold text-emerald-ink"><Check className="size-3.5" /> Done today</span>
        ) : (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-white transition group-hover:scale-105"><Camera className="size-3.5" /> Snap</span>
        )}
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1.5" aria-label="Last 7 days">
        {week.map((d) => {
          const look = byDate.get(d);
          return (
            <div key={d} className="text-center">
              <div className={cn("relative aspect-square overflow-hidden rounded-xl", look ? "bg-emerald" : "bg-ink/5", d === today && !look && "ring-2 ring-emerald/50 ring-offset-1")}>
                {look?.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={look.imageUrl} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                )}
              </div>
              <p className="mt-1 text-[0.6rem] font-semibold uppercase text-ink-muted">{new Date(`${d}T12:00`).toLocaleDateString(uiLocale(), { weekday: "narrow" })}</p>
            </div>
          );
        })}
      </div>
      <p className="mt-3 min-h-5 text-sm text-ink-muted">
        {isLoading ? "" : stats.doneToday
          ? "Today's look is in ✦ See you tomorrow."
          : stats.atRisk
            ? `Snap today's look to keep your ${stats.current}-day streak going.`
            : "Got ready? Snap today's look and start a streak."}
      </p>
    </Link>
  );
}
