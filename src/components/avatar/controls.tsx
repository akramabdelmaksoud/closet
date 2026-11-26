"use client";

import { Check } from "lucide-react";
import { useMemo } from "react";
import { avatarFromTraits, type AvatarConfig } from "@/lib/avatar/model";
import { useAvatar, useProfile } from "@/lib/hooks/queries";
import { audienceOf } from "@/lib/profile/traits";
import { cn } from "@/lib/utils";

/**
 * The person's avatar: their saved one, or a first draft built from their sign-up answers.
 * Hijab users' avatars always wear a hijab (everything they see stays hijab-checked).
 */
export function useMyAvatar() {
  const { data: profile } = useProfile();
  const { data: saved, isLoading } = useAvatar();
  const audience = audienceOf(profile);
  const avatar = useMemo<AvatarConfig | null>(() => {
    if (!profile) return null;
    const base = saved ?? avatarFromTraits(profile.displayName?.split(" ")[0] || "Me", profile.traits ?? null, audience === "hijab");
    const gender = base.gender ?? (profile.traits?.gender === "male" ? "male" : "female");
    return { ...base, gender, hijabOn: audience === "hijab" ? true : gender === "male" ? false : base.hijabOn };
  }, [profile, saved, audience]);
  return { avatar, isNew: !saved, isLoading: isLoading || !profile, audience };
}

export function Slider({ label, value, min, max, step = 1, onChange, format }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="block">
      <span className="flex items-center justify-between text-xs font-semibold text-ink-soft">
        <span>{label}</span>
        <span className="tabular-nums text-ink-muted">{format ? format(value) : value}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1.5 h-2 w-full cursor-pointer appearance-none rounded-full bg-ink/10 accent-emerald-deep"
      />
    </label>
  );
}

export function ChipRow<K extends string>({ label, value, options, onChange }: { label?: string; value: K; options: { key: K; label: string }[]; onChange: (v: K) => void }) {
  return (
    <div>
      {label && <p className="mb-1.5 text-xs font-semibold text-ink-soft">{label}</p>}
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button key={o.key} type="button" onClick={() => onChange(o.key)} aria-pressed={value === o.key} className={cn("rounded-full px-3 py-1.5 text-xs font-semibold transition", value === o.key ? "bg-ink text-white" : "bg-white/80 text-ink-soft hover:bg-white")}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Swatches({ label, value, colors, onChange }: { label?: string; value: string | null; colors: (string | { hex: string; label: string })[]; onChange: (hex: string) => void }) {
  return (
    <div>
      {label && <p className="mb-1.5 text-xs font-semibold text-ink-soft">{label}</p>}
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => {
          const hex = typeof c === "string" ? c : c.hex;
          const name = typeof c === "string" ? c : c.label;
          const on = value?.toLowerCase() === hex.toLowerCase();
          return (
            <button key={hex} type="button" title={name} aria-label={name} aria-pressed={on} onClick={() => onChange(hex)} className={cn("grid size-9 place-items-center rounded-full shadow-pearl ring-2 transition", on ? "ring-emerald" : "ring-white hover:scale-110")} style={{ background: hex }}>
              {on && <Check className="size-4 text-white drop-shadow" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
