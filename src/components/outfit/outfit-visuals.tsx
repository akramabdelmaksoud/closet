"use client";

import { motion } from "framer-motion";
import { itemSlot, sortBySlot } from "@/lib/engine/recommend";
import type { ClothingItem, ScoreBreakdown } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ItemVisual } from "@/components/garment/item-visual";

/** Editorial flat-lay collage: hero pieces large, accessories small. */
export function OutfitCollage({ items, className }: { items: ClothingItem[]; className?: string }) {
  const sorted = sortBySlot(items);
  const hero = sorted.filter((i) => ["outer", "top", "dress", "bottom"].includes(itemSlot(i))).slice(0, 3);
  const rest = sorted.filter((i) => !hero.includes(i)).slice(0, 4);
  if (!items.length) {
    return <div className={cn("grid aspect-square place-items-center rounded-[1.6rem] bg-ice-soft text-xs text-ink-muted", className)}>No pieces</div>;
  }
  return (
    <div className={cn("grid aspect-square grid-cols-3 grid-rows-3 gap-1.5 rounded-[1.6rem] bg-white/60 p-1.5", className)}>
      {hero.map((item, i) => (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: i * 0.07 }}
          className={cn(i === 0 ? "col-span-2 row-span-2" : "col-span-1 row-span-1", hero.length === 1 && "col-span-3 row-span-2", hero.length === 2 && i === 1 && "row-span-2")}
        >
          <ItemVisual item={item} className="h-full w-full rounded-2xl" />
        </motion.div>
      ))}
      {rest.map((item, i) => (
        <motion.div key={item.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + i * 0.06 }} className="col-span-1 row-span-1">
          <ItemVisual item={item} className="h-full w-full rounded-2xl" />
        </motion.div>
      ))}
    </div>
  );
}

/** Animated compatibility score ring. */
export function ScoreRing({ score, size = 76, stroke = 7, label = "Match", className }: { score: number; size?: number; stroke?: number; label?: string; className?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const id = `ring-${size}-${stroke}`;
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }} role="img" aria-label={`${label} score ${score} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#14B88F" />
            <stop offset="50%" stopColor="#00BFA6" />
            <stop offset="100%" stopColor="#246BFD" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(14,42,47,0.08)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (c * Math.max(0, Math.min(100, score))) / 100 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[1.6em] font-bold leading-none text-ink" style={{ fontSize: size * 0.3 }}>{score}</span>
        {size >= 64 && <span className="text-[0.55rem] font-semibold uppercase tracking-[0.2em] text-ink-muted">{label}</span>}
      </div>
    </div>
  );
}

const BREAKDOWN_LABELS: Record<keyof ScoreBreakdown, string> = {
  color: "Color harmony",
  season: "Season",
  occasion: "Occasion",
  style: "Style",
  weather: "Weather",
  balance: "Proportion",
};

export function ScoreBreakdownBars({ breakdown }: { breakdown: ScoreBreakdown }) {
  return (
    <dl className="grid grid-cols-2 gap-x-5 gap-y-2.5">
      {(Object.keys(BREAKDOWN_LABELS) as (keyof ScoreBreakdown)[]).map((k, i) => (
        <div key={k}>
          <div className="flex justify-between text-[0.7rem] font-semibold text-ink-soft">
            <dt>{BREAKDOWN_LABELS[k]}</dt>
            <dd>{Math.round(breakdown[k] * 100)}</dd>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/5">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-emerald via-teal to-royal"
              initial={{ width: 0 }}
              animate={{ width: `${Math.round(breakdown[k] * 100)}%` }}
              transition={{ delay: 0.1 + i * 0.06, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>
      ))}
    </dl>
  );
}
