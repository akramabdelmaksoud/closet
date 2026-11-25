"use client";

import { motion } from "framer-motion";
import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, Droplets, Footprints, Gem, Layers, Moon, Sun, Wind } from "lucide-react";
import { Skeleton } from "@/components/ui/misc";
import { dressingAdvice, weatherMood, type WeatherMood } from "@/lib/engine/weather";
import { useProfile, useSettings, useWeather } from "@/lib/hooks/queries";
import { personalContext } from "@/lib/profile/traits";
import { formatTemp } from "@/lib/utils";

const ICON: Record<WeatherMood, typeof Sun> = { sun: Sun, cloud: Cloud, rain: CloudRain, snow: CloudSnow, storm: CloudLightning, fog: CloudFog, night: Moon };

export function WeatherCard() {
  const { data: w, isLoading, isError } = useWeather();
  const { data: settings } = useSettings();
  const { data: profile } = useProfile();
  const unit = settings?.temperatureUnit ?? "c";

  if (isLoading) return <Skeleton className="h-[360px] rounded-4xl" />;
  if (isError || !w) {
    return (
      <div className="glass rounded-4xl p-6">
        <p className="eyebrow">Today&apos;s weather</p>
        <p className="mt-2 text-sm text-ink-muted">Weather is unavailable right now. Add your city in Profile for forecast-aware styling.</p>
      </div>
    );
  }
  const mood = weatherMood(w);
  const Icon = ICON[mood];
  const advice = dressingAdvice(w, personalContext(profile));

  return (
    <div className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-[#0B5E55] via-[#0A6F7A] to-[#1A4FCC] p-6 text-white shadow-lift">
      <motion.div className="absolute -right-10 -top-10 size-48 rounded-full bg-aqua/40 blur-3xl" animate={{ scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 7 }} aria-hidden />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-aqua">Today · {w.location}</p>
          <p className="mt-2 font-display text-6xl font-semibold leading-none">{formatTemp(w.tempC, unit)}</p>
          <p className="mt-1 text-sm text-white/80">
            {w.condition} · feels {formatTemp(w.feelsLikeC, unit)} · H {formatTemp(w.highC, unit)} L {formatTemp(w.lowC, unit)}
          </p>
        </div>
        <motion.div animate={{ y: [0, -6, 0], rotate: mood === "sun" ? [0, 20, 0] : 0 }} transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}>
          <Icon className="size-14 text-aqua drop-shadow-[0_0_18px_rgba(142,245,212,0.6)]" aria-hidden />
        </motion.div>
      </div>
      <div className="relative mt-3 flex gap-4 text-xs text-white/80">
        <span className="inline-flex items-center gap-1"><Droplets className="size-3.5" /> {Math.round(w.precipitationChance)}%</span>
        <span className="inline-flex items-center gap-1"><Wind className="size-3.5" /> {Math.round(w.windKph)} km/h</span>
        <span className="inline-flex items-center gap-1"><Sun className="size-3.5" /> UV {Math.round(w.uvIndex)}</span>
      </div>
      <p className="relative mt-5 font-display text-xl italic">{advice.headline}</p>
      <div className="relative mt-4 grid gap-3 sm:grid-cols-3">
        {[
          { icon: Layers, title: "Layers", list: advice.layers },
          { icon: Footprints, title: "Shoes", list: advice.shoes },
          { icon: Gem, title: "Accessories", list: advice.accessories },
        ].map((g, i) => (
          <motion.div key={g.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.08 }} className="rounded-3xl bg-white/10 p-3.5 backdrop-blur">
            <p className="flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-aqua"><g.icon className="size-3.5" /> {g.title}</p>
            <ul className="mt-2 space-y-1 text-[0.8rem] leading-snug text-white/90">
              {g.list.slice(0, 3).map((x) => <li key={x}>{x}</li>)}
            </ul>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
