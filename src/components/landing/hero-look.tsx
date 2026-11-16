"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Tilt } from "@/components/fx/effects";
import { GarmentArt } from "@/components/garment/garment-art";
import { ScoreRing } from "@/components/outfit/outfit-visuals";

const PIECES = [
  { c: "coats", col: "#C9A27A", cls: "col-span-2 row-span-2" },
  { c: "blouses", col: "#14B88F", cls: "" },
  { c: "trousers", col: "#EFE6D2", cls: "" },
  { c: "heels", col: "#D9B8A0", cls: "" },
  { c: "bags", col: "#B98B55", cls: "" },
  { c: "necklaces", col: "#D1AE52", cls: "" },
];

/** Animated hero "outfit generation" showcase. */
export function HeroLook() {
  return (
    <Tilt className="relative mx-auto w-full max-w-md">
      <motion.div initial={{ opacity: 0, y: 40, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} className="glass-strong rounded-[2.5rem] p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="eyebrow">Dinner · Quiet Luxury</p>
            <p className="font-display text-3xl font-semibold">Golden Hour</p>
          </div>
          <ScoreRing score={98} />
        </div>
        <div className="mt-4 grid grid-cols-3 grid-rows-3 gap-2">
          {PIECES.map((p, i) => (
            <motion.div
              key={p.c}
              className={`aspect-square rounded-2xl bg-gradient-to-br from-white to-ice-soft p-2 ${p.cls}`}
              initial={{ opacity: 0, scale: 0.6, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.12, type: "spring", stiffness: 200, damping: 16 }}
            >
              <GarmentArt category={p.c} color={p.col} backdrop={false} />
            </motion.div>
          ))}
        </div>
        <ul className="mt-4 space-y-1.5">
          {["Excellent color harmony — analogous warmth", "Perfectly pitched for dinner", "Balanced proportions with a single focal point"].map((r, i) => (
            <motion.li key={r} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.4 + i * 0.15 }} className="flex items-center gap-2 text-sm text-ink-soft">
              <Check className="size-4 text-emerald-deep" /> {r}
            </motion.li>
          ))}
        </ul>
      </motion.div>
      <motion.div className="glass absolute -left-6 top-24 hidden rounded-3xl px-4 py-3 sm:block" animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 5 }}>
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">Today</p>
        <p className="font-display text-2xl font-semibold">18° · Clear</p>
      </motion.div>
      <motion.div className="glass absolute -right-4 bottom-16 hidden rounded-3xl px-4 py-3 sm:block" animate={{ y: [0, 10, 0] }} transition={{ repeat: Infinity, duration: 6 }}>
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">Cost per wear</p>
        <p className="font-display text-2xl font-semibold">$4.20</p>
      </motion.div>
    </Tilt>
  );
}
