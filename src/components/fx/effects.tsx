"use client";

import { animate, motion, useInView, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Floating glowing orbs — the living backdrop of every screen. */
export function Orbs({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none fixed inset-0 -z-10 overflow-hidden", className)} aria-hidden>
      <div className="absolute -left-32 -top-40 size-[22rem] rounded-full lg:size-[34rem] lg:animate-float bg-[radial-gradient(circle_at_30%_30%,rgba(142,245,212,0.75),rgba(20,184,143,0.18)_55%,transparent_70%)] blur-3xl" />
      <div className="absolute -right-40 top-1/4 hidden size-[30rem] animate-float-slow rounded-full lg:block bg-[radial-gradient(circle_at_60%_40%,rgba(36,107,253,0.35),rgba(223,248,255,0.25)_55%,transparent_70%)] blur-3xl [animation-delay:-6s]" />
      <div className="absolute -bottom-48 left-1/3 hidden size-[36rem] animate-float rounded-full lg:block bg-[radial-gradient(circle,rgba(0,191,166,0.28),rgba(223,248,255,0.4)_50%,transparent_70%)] blur-3xl [animation-delay:-12s]" />
      <div className="absolute inset-0 bg-[radial-gradient(rgba(14,42,47,0.045)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]" />
    </div>
  );
}

/** Soft aqua glow that trails the cursor on precise-pointer devices. */
export function CursorGlow() {
  const x = useMotionValue(-400);
  const y = useMotionValue(-400);
  const sx = useSpring(x, { stiffness: 140, damping: 22, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 140, damping: 22, mass: 0.6 });
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setEnabled(fine);
    if (!fine) return;
    const move = (e: PointerEvent) => {
      x.set(e.clientX - 200);
      y.set(e.clientY - 200);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [x, y]);

  if (!enabled) return null;
  return (
    <motion.div
      aria-hidden
      style={{ x: sx, y: sy }}
      className="pointer-events-none fixed left-0 top-0 z-[1] size-[400px] rounded-full bg-[radial-gradient(circle,rgba(142,245,212,0.28),rgba(36,107,253,0.08)_45%,transparent_70%)] mix-blend-multiply"
    />
  );
}

/** RR monogram. */
export function Logo({ className, withWord = true }: { className?: string; withWord?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)} data-no-translate dir="ltr">
      <span className="relative grid size-9 place-items-center rounded-full bg-lux-gradient shadow-glow">
        <span className="font-display text-[0.95rem] font-bold italic tracking-tighter text-white">RR</span>
        <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/40" />
      </span>
      {withWord && (
        <span className="font-display text-xl font-semibold tracking-tight text-ink">
          RR <span className="italic text-emerald-deep">Closet</span>
        </span>
      )}
    </span>
  );
}

/** Luxury loader — orbiting pearls around the monogram. */
export function LuxuryLoader({ label = "Curating", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-5", className)} role="status" aria-live="polite">
      <div className="relative size-20">
        <div className="absolute inset-0 animate-spin-slow rounded-full border border-dashed border-emerald/40" />
        <motion.div
          className="absolute inset-2 rounded-full border-2 border-transparent border-t-emerald border-r-royal"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.4, ease: "linear" }}
        />
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_12px_rgba(142,245,212,0.9)]"
            animate={{ rotate: 360 }}
            style={{ transformOrigin: "0 0" }}
            transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut", delay: i * 0.25 }}
          >
            <span className="absolute -left-1 -top-[34px] size-2 rounded-full bg-gradient-to-br from-aqua to-royal" />
          </motion.span>
        ))}
        <div className="absolute inset-0 grid place-items-center">
          <span className="font-display text-xl font-bold italic text-emerald-deep">RR</span>
        </div>
      </div>
      <p className="eyebrow">{label}…</p>
    </div>
  );
}

const THINKING = ["Reading your closet", "Balancing the palette", "Checking the forecast", "Matching the occasion", "Adding finishing touches"];

/** AI thinking animation — morphing gradient blob with cycling status. */
export function AiThinking({ className, compact, messages = THINKING }: { className?: string; compact?: boolean; messages?: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % messages.length), 1300);
    return () => clearInterval(t);
  }, [messages.length]);
  const THINKING_TEXT = messages;
  return (
    <div className={cn("flex items-center gap-3", className)} role="status" aria-live="polite">
      <div className="relative size-9">
        <motion.div
          className="absolute inset-0 bg-gradient-to-br from-aqua via-teal to-royal opacity-90 blur-[1px]"
          animate={{
            borderRadius: ["42% 58% 70% 30% / 45% 45% 55% 55%", "70% 30% 46% 54% / 30% 39% 61% 70%", "42% 58% 70% 30% / 45% 45% 55% 55%"],
            rotate: [0, 180, 360],
          }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="absolute inset-[30%] rounded-full bg-white/80" />
      </div>
      {!compact && (
        <motion.span key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-sm font-medium text-ink-soft">
          {THINKING_TEXT[i % THINKING_TEXT.length]}
          <span className="inline-flex w-5">
            <motion.span animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1.2 }}>…</motion.span>
          </span>
        </motion.span>
      )}
    </div>
  );
}

/** Scroll-reveal wrapper. */
export function Reveal({ children, delay = 0, className, y = 24 }: { children: React.ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Counts up to a value when scrolled into view. */
export function AnimatedNumber({ value, format = (n: number) => Math.round(n).toLocaleString(), className }: { value: number; format?: (n: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => format(v));
  useEffect(() => {
    if (!inView) return;
    const c = animate(mv, value, { duration: 1.4, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [inView, value, mv]);
  return <motion.span ref={ref} className={className}>{text}</motion.span>;
}

/** 3D tilt-on-hover card wrapper. */
export function Tilt({ children, className, max = 6 }: { children: React.ReactNode; className?: string; max?: number }) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 200, damping: 20 });
  const sry = useSpring(ry, { stiffness: 200, damping: 20 });
  return (
    <motion.div
      className={className}
      style={{ rotateX: srx, rotateY: sry, transformPerspective: 900 }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        ry.set(((e.clientX - r.left) / r.width - 0.5) * max * 2);
        rx.set(-((e.clientY - r.top) / r.height - 0.5) * max * 2);
      }}
      onPointerLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}
