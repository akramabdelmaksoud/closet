"use client";

import { motion } from "framer-motion";
import { Camera, Check, Flame, Lock, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { LiveCamera } from "@/components/streak/live-camera";
import { ReminderToggle } from "@/components/streak/reminder-toggle";
import { useToday } from "@/components/streak/streak-card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/misc";
import { lastDays, nextMilestone, streakStats, STREAK_MILESTONES } from "@/lib/engine/streak";
import { useAddDailyLook, useDailyLooks } from "@/lib/hooks/queries";
import type { DailyLook } from "@/lib/types";
import { cn, todayISO, uiLocale } from "@/lib/utils";

const fmt = (d: string, opts: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00`).toLocaleDateString(uiLocale(), opts);

export default function StreakPage() {
  const { data: looks = [], isLoading: loadingLooks } = useDailyLooks();
  const now = useToday();
  const isLoading = loadingLooks || !now;
  const add = useAddDailyLook();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [viewing, setViewing] = useState<DailyLook | null>(null);
  const today = now ?? "";
  const stats = useMemo(() => streakStats(looks.map((l) => l.date), today), [looks, today]);
  const days = useMemo(() => (now ? lastDays(14, now) : []), [now]);
  const byDate = useMemo(() => new Map(looks.map((l) => [l.date, l])), [looks]);
  const todayLook = byDate.get(today);
  const goal = nextMilestone(stats.current);

  const submit = async (photo: Blob, date: string) => {
    try {
      await add.mutateAsync({ date, photo });
      setCameraOpen(false);
      const next = streakStats([...looks.map((l) => l.date), date], todayISO()).current;
      toast.success(`${next}-day streak ✦`, {
        description: STREAK_MILESTONES.includes(next) ? `Milestone unlocked — ${next} days of getting ready beautifully!` : "Today's look is saved to your profile.",
      });
    } catch (e) {
      toast.error("Couldn't post your look", { description: e instanceof Error ? e.message : "Please try again." });
      throw e;
    }
  };

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Daily Look</p>
        <h1 className="mt-1 text-4xl font-semibold sm:text-5xl">Your <span className="text-lux italic">streak</span></h1>
        <p className="mt-1 max-w-xl text-ink-muted">Got ready? Snap a live photo of today&apos;s look. Post every day to grow your streak.</p>
      </header>

      <section className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="glass rounded-4xl p-6 sm:p-8">
          <div className="flex items-center gap-4">
            <motion.span
              initial={{ scale: 0.8, rotate: -8 }}
              animate={{ scale: 1, rotate: 0 }}
              className={cn("grid size-20 shrink-0 place-items-center rounded-3xl", stats.current ? "bg-gradient-to-br from-[#FFB547] to-[#FF5E62] text-white shadow-glow" : "bg-aqua/40 text-emerald-ink")}
            >
              <Flame className="size-10" />
            </motion.span>
            <div>
              <p className="font-display text-6xl font-semibold leading-none">{isLoading ? "–" : stats.current}</p>
              <p className="mt-1 text-sm font-semibold text-ink-soft">day streak</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            {[
              ["Longest", stats.longest],
              ["Total looks", stats.total],
              ["Next goal", goal],
            ].map(([label, v]) => (
              <div key={label} className="rounded-3xl bg-white/70 p-3">
                <p className="font-display text-2xl font-semibold">{v}</p>
                <p className="text-[0.65rem] font-semibold uppercase tracking-wider text-ink-muted">{label}</p>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <div className="h-2 overflow-hidden rounded-full bg-ink/5">
              <motion.div className="h-full rounded-full bg-lux-gradient" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (stats.current / goal) * 100)}%` }} transition={{ duration: 0.8 }} />
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted"><Trophy className="size-3.5" /> {goal - stats.current} more day{goal - stats.current === 1 ? "" : "s"} to your {goal}-day milestone</p>
          </div>

          <div className="mt-6 grid grid-cols-7 gap-1.5" aria-label="Last 14 days">
            {days.map((d) => {
              const look = byDate.get(d);
              return (
                <button
                  key={d}
                  type="button"
                  disabled={!look}
                  onClick={() => look && setViewing(look)}
                  className={cn("relative aspect-square overflow-hidden rounded-xl", look ? "bg-emerald" : "bg-ink/5", d === today && !look && "ring-2 ring-emerald/50 ring-offset-1")}
                  aria-label={`${fmt(d, { weekday: "long", month: "short", day: "numeric" })}${look ? " — look posted" : ""}`}
                >
                  {look?.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={look.imageUrl} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  )}
                  <span className={cn("absolute bottom-0.5 left-0 right-0 text-center text-[0.55rem] font-bold", look ? "text-white drop-shadow" : "text-ink-muted")}>{fmt(d, { day: "numeric" })}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="glass flex flex-col overflow-hidden rounded-4xl">
          {isLoading ? (
            <Skeleton className="m-5 flex-1 rounded-3xl" />
          ) : todayLook ? (
            <>
              <button type="button" onClick={() => setViewing(todayLook)} className="relative aspect-[3/4] w-full overflow-hidden bg-ink/5 lg:aspect-auto lg:flex-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={todayLook.imageUrl} alt="Today's look" className="absolute inset-0 h-full w-full object-cover" />
              </button>
              <div className="flex items-center gap-2 p-5">
                <span className="grid size-9 place-items-center rounded-full bg-aqua/50 text-emerald-ink"><Check className="size-4" /></span>
                <div>
                  <p className="font-semibold">Today&apos;s look is in</p>
                  <p className="text-xs text-ink-muted">Come back tomorrow to keep the streak going.</p>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <span className="grid size-16 place-items-center rounded-full bg-aqua-gradient text-emerald-ink"><Camera className="size-7" /></span>
              <p className="mt-4 font-display text-3xl font-semibold">{stats.atRisk ? "Keep it going!" : "Ready for today?"}</p>
              <p className="mt-1 max-w-xs text-sm text-ink-muted">
                {stats.atRisk ? `Post today's look before midnight to keep your ${stats.current}-day streak.` : "Snap your outfit after getting ready. You'll see the photo before you post it."}
              </p>
              <Button size="lg" className="mt-5" onClick={() => setCameraOpen(true)}>
                <Camera /> Take today&apos;s look
              </Button>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted"><Lock className="size-3" /> Live camera only · private to you</p>
            </div>
          )}
        </div>
      </section>

      <ReminderToggle />

      <section>
        <h2 className="text-3xl font-semibold">Your looks</h2>
        {looks.length === 0 ? (
          <p className="mt-2 text-ink-muted">Your daily looks will collect here, one for every day you post.</p>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
            {looks.map((l, i) => (
              <motion.button
                key={l.id}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.3) }}
                onClick={() => setViewing(l)}
                className="group relative aspect-[3/4] overflow-hidden rounded-2xl bg-ink/5"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={l.imageUrl} alt={`Look from ${fmt(l.date, { month: "long", day: "numeric" })}`} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/45 px-2 py-0.5 text-[0.6rem] font-semibold text-white backdrop-blur">{fmt(l.date, { month: "short", day: "numeric" })}</span>
              </motion.button>
            ))}
          </div>
        )}
      </section>

      <LiveCamera open={cameraOpen} onClose={() => setCameraOpen(false)} onSubmit={submit} />

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        {viewing && (
          <DialogContent title={fmt(viewing.date, { weekday: "long", month: "long", day: "numeric" })}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={viewing.imageUrl} alt="Daily look" className="max-h-[70dvh] w-full rounded-3xl object-contain" />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
