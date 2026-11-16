"use client";

import { motion } from "framer-motion";
import { Check, Crown } from "lucide-react";
import { Tilt } from "@/components/fx/effects";
import { ScoreRing } from "@/components/outfit/outfit-visuals";

const PHOTOS = [
  { src: "/images/inspo/hq-hero.jpg", alt: "Hijabi woman in an elegant beige look", cls: "col-span-2 row-span-2" },
  { src: "/images/inspo/hj-1.jpg", alt: "Hijabi street style in a mustard maxi dress", cls: "" },
  { src: "/images/inspo/hq-sd.jpg", alt: "Hijab with a denim jacket and hat", cls: "" },
  { src: "/images/inspo/hq-gl.jpg", alt: "Glamorous red lace with a blush hijab", cls: "col-span-2" },
  { src: "/images/inspo/hq-pc.jpg", alt: "Hijabi poetcore look with a book", cls: "" },
];

/** Hero showcase — real hijabi looks with an animated AI score. */
export function HeroLook() {
  return (
    <Tilt className="relative mx-auto w-full max-w-md" max={4}>
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        className="glass-strong rounded-[2.5rem] p-3"
      >
        <div className="grid aspect-[4/5] grid-cols-3 grid-rows-3 gap-2">
          {PHOTOS.map((p, i) => (
            <motion.div
              key={p.src}
              className={`relative overflow-hidden rounded-[1.4rem] ${p.cls}`}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 + i * 0.12, type: "spring", stiffness: 160, damping: 18 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={p.alt} className="h-full w-full object-cover object-[50%_25%] transition-transform duration-700 hover:scale-105" fetchPriority={i === 0 ? "high" : "auto"} />
            </motion.div>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-4">
          <div>
            <p className="eyebrow flex items-center gap-1.5"><Crown className="size-3.5" /> Hijabi Edit · Dinner</p>
            <p className="font-display text-2xl font-semibold">Golden Hour</p>
          </div>
          <ScoreRing score={98} size={64} stroke={6} />
        </div>
      </motion.div>
      <motion.div className="glass absolute -left-6 top-16 hidden rounded-3xl px-4 py-3 sm:block" animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 5 }}>
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">Hijab of the day</p>
        <p className="flex items-center gap-2 font-display text-xl font-semibold"><span className="size-4 rounded-full bg-[#B07A48] ring-2 ring-white" /> Caramel satin</p>
      </motion.div>
      <motion.div className="glass absolute -right-4 bottom-24 hidden rounded-3xl px-4 py-3 sm:block" animate={{ y: [0, 10, 0] }} transition={{ repeat: Infinity, duration: 6 }}>
        <p className="flex items-center gap-1.5 text-sm font-semibold text-ink"><Check className="size-4 text-emerald-deep" /> Modest &amp; on-trend</p>
      </motion.div>
    </Tilt>
  );
}
