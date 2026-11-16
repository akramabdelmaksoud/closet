"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { cn } from "@/lib/utils";

export interface BarDatum {
  label: string;
  value: number;
  display?: string;
  /** Only when the color IS the data (e.g. garment colors). */
  swatch?: string;
  hint?: string;
}

/**
 * Animated horizontal bar list — single sequential hue, baseline-anchored,
 * rounded data-ends, direct value labels, hover/focus tooltip.
 */
export function BarList({ data, className, ariaLabel }: { data: BarDatum[]; className?: string; ariaLabel: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const [hover, setHover] = useState<number | null>(null);
  return (
    <figure className={cn("relative", className)}>
      <ul className="space-y-2.5" aria-label={ariaLabel}>
        {data.map((d, i) => (
          <li
            key={d.label}
            tabIndex={0}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            className="group relative rounded-xl outline-none"
            aria-label={`${d.label}: ${d.display ?? d.value}`}
          >
            <div className="mb-1 flex items-center justify-between gap-3 text-xs">
              <span className="flex min-w-0 items-center gap-2 font-semibold text-ink-soft">
                {d.swatch && <span className="size-3 shrink-0 rounded-full ring-1 ring-ink/15" style={{ background: d.swatch }} aria-hidden />}
                <span className="truncate">{d.label}</span>
              </span>
              <span className="shrink-0 tabular-nums text-ink">{d.display ?? d.value}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-ink/[0.06]">
              <motion.div
                className={cn("h-full rounded-full bg-gradient-to-r from-emerald-deep to-teal transition-opacity", hover != null && hover !== i && "opacity-40")}
                initial={{ width: 0 }}
                whileInView={{ width: `${Math.max(3, (d.value / max) * 100)}%` }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            {hover === i && d.hint && (
              <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="pointer-events-none absolute -top-9 right-0 z-10 rounded-xl bg-ink px-3 py-1.5 text-[0.7rem] font-medium text-white shadow-lift" role="tooltip">
                {d.hint}
              </motion.div>
            )}
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** Single-value meter (e.g. closet utilization). */
export function Meter({ value, label }: { value: number; label: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <div className="flex items-baseline justify-between">
        <span className="font-display text-5xl font-semibold">{pct}%</span>
        <span className="text-xs font-semibold text-ink-muted">{label}</span>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-ink/[0.06]">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-emerald-deep via-teal to-royal" initial={{ width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
      </div>
    </div>
  );
}
