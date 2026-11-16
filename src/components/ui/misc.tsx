import * as React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("shimmer rounded-2xl", className)} aria-hidden />;
}

export function Badge({ className, tone = "default", ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: "default" | "emerald" | "royal" | "ink" }) {
  const tones = {
    default: "bg-white/80 text-ink-soft border-ink/5",
    emerald: "bg-aqua/40 text-emerald-ink border-emerald/20",
    royal: "bg-ice text-royal-deep border-royal/15",
    ink: "bg-ink text-white border-ink",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.7rem] font-semibold tracking-wide", tones[tone], className)} {...props} />;
}

export function Chip({ active, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-all duration-300",
        active
          ? "border-transparent bg-ink text-white shadow-lift"
          : "border-ink/10 bg-white/70 text-ink-soft backdrop-blur hover:border-emerald/40 hover:bg-white hover:text-ink",
        className,
      )}
      {...props}
    />
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("glass rounded-4xl p-5 sm:p-6", className)} {...props} />;
}

export function SectionHeader({ eyebrow, title, action, className }: { eyebrow?: string; title: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="glass flex flex-col items-center rounded-4xl px-6 py-14 text-center">
      {icon && <div className="mb-4 grid size-16 place-items-center rounded-full bg-aqua-gradient text-emerald-ink shadow-glow">{icon}</div>}
      <h3 className="text-2xl font-semibold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-ink-muted">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
