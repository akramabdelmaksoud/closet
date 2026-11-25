"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Logo, LuxuryLoader } from "@/components/fx/effects";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { STYLE_TYPES } from "@/lib/constants/styles";
import { useProfile, useSeedDemo, useUpdateProfile } from "@/lib/hooks/queries";
import {
  AGE_RANGES,
  BODY_SHAPES,
  FITS,
  SKIN_TONES,
  UNDERTONES,
  audienceOf,
  type AgeRange,
  type BodyShape,
  type FitPreference,
  type Gender,
  type Modesty,
  type ProfileTraits,
  type SkinTone,
  type Undertone,
} from "@/lib/profile/traits";
import type { StyleType } from "@/lib/types";
import { cn } from "@/lib/utils";

type StepKey = "welcome" | "name" | "gender" | "modesty" | "age" | "body" | "shape" | "skin" | "fit" | "style" | "city" | "closet";

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center"><LuxuryLoader /></div>}>
      <Onboarding />
    </Suspense>
  );
}

function Onboarding() {
  const router = useRouter();
  const params = useSearchParams();
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const seed = useSeedDemo();

  // Returning users (already onboarded, or editing) keep all their data: no sample closet step.
  const returning = !!profile?.onboarded || params.get("edit") === "1";

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [name, setName] = useState("");
  const [styles, setStyles] = useState<StyleType[]>([]);
  const [city, setCity] = useState("");
  const [sample, setSample] = useState(true);
  const [gender, setGender] = useState<Gender | null>(null);
  const [modesty, setModesty] = useState<Modesty | null>(null);
  const [age, setAge] = useState<AgeRange | null>(null);
  const [metric, setMetric] = useState(true);
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [shape, setShape] = useState<BodyShape>("unsure");
  const [skin, setSkin] = useState<SkinTone | null>(null);
  const [undertone, setUndertone] = useState<Undertone>("unsure");
  const [fit, setFit] = useState<FitPreference>("regular");
  const [finishing, setFinishing] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Prefill from the existing profile (never overwrite what they already have).
  useEffect(() => {
    if (!profile || hydrated) return;
    setHydrated(true);
    if (profile.displayName) setName(profile.displayName);
    if (profile.preferredStyles?.length) setStyles(profile.preferredStyles);
    if (profile.city) setCity(profile.city);
    const t = profile.traits;
    if (t) {
      setGender(t.gender);
      setModesty(t.modesty);
      setAge(t.ageRange);
      if (t.heightCm) setHeight(String(t.heightCm));
      if (t.weightKg) setWeight(String(t.weightKg));
      setShape(t.bodyShape);
      setSkin(t.skinTone ?? null);
      setUndertone(t.undertone);
      setFit(t.fit);
    } else if (profile.onboarded) {
      // Accounts from before personal profiles were set up hijab-first — keep that as the starting point.
      setGender("female");
      setModesty(profile.wearsHijab === false ? "standard" : "hijab");
    }
  }, [profile, hydrated]);

  const steps = useMemo<StepKey[]>(() => {
    const list: StepKey[] = ["welcome", "name", "gender"];
    if (gender !== "male") list.push("modesty");
    list.push("age", "body", "shape", "skin", "fit", "style", "city");
    if (!returning) list.push("closet");
    return list;
  }, [gender, returning]);
  const key = steps[Math.min(step, steps.length - 1)];

  const go = (d: number) => {
    setDir(d);
    setStep((s) => Math.max(0, Math.min(steps.length - 1, s + d)));
  };

  const canContinue =
    (key !== "name" || !!name.trim()) && (key !== "gender" || !!gender) && (key !== "modesty" || !!modesty) && (key !== "age" || !!age);

  const toCm = (v: string) => {
    const n = parseFloat(v);
    if (!n) return null;
    const cm = metric ? n : n * 2.54;
    return cm >= 100 && cm <= 230 ? Math.round(cm) : null;
  };
  const toKg = (v: string) => {
    const n = parseFloat(v);
    if (!n) return null;
    const kg = metric ? n : n * 0.4536;
    return kg >= 25 && kg <= 300 ? Math.round(kg) : null;
  };

  const finish = async () => {
    if (!gender || !age) return;
    setFinishing(true);
    const finalModesty: Modesty = gender === "male" ? "standard" : modesty ?? "standard";
    const traits: ProfileTraits = {
      version: 1,
      gender,
      modesty: finalModesty,
      ageRange: age,
      heightCm: toCm(height),
      weightKg: toKg(weight),
      bodyShape: shape,
      skinTone: skin,
      undertone,
      fit: finalModesty === "hijab" && fit === "fitted" ? "regular" : fit,
    };
    const modestStyle = finalModesty !== "standard";
    const finalStyles: StyleType[] = modestStyle
      ? Array.from(new Set<StyleType>([...styles, "modest"]))
      : gender === "male" ? styles.filter((s) => s !== "modest") : styles;
    try {
      await update.mutateAsync({ displayName: name.trim(), preferredStyles: finalStyles, city: city.trim() || null, traits, onboarded: true });
      if (!returning && sample) await seed.mutateAsync({ audience: audienceOf({ traits, wearsHijab: finalModesty === "hijab" }) });
      router.replace(params.get("edit") === "1" ? "/profile" : "/home");
    } catch {
      setFinishing(false);
    }
  };

  if (finishing) return <div className="grid min-h-dvh place-items-center"><LuxuryLoader label="Tailoring your closet" /></div>;

  const isLast = step >= steps.length - 1;
  const female = gender !== "male";
  const n = (k: StepKey) => `Step ${steps.indexOf(k)} of ${steps.length - 1}`;

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5 py-8">
      <div className="flex items-center justify-between gap-4">
        <Logo />
        <div className="flex flex-wrap justify-end gap-1.5" aria-label={`Step ${step + 1} of ${steps.length}`}>
          {steps.map((s, i) => <motion.span key={s} className="h-1.5 rounded-full bg-emerald-deep" animate={{ width: i === step ? 22 : 6, opacity: i <= step ? 1 : 0.2 }} />)}
        </div>
      </div>

      <div className="relative flex flex-1 items-center">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.section
            key={key}
            initial={{ opacity: 0, x: dir * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -40 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="w-full py-8"
          >
            {key === "welcome" && (
              <div className="text-center">
                <motion.div className="mx-auto mb-8 grid size-28 place-items-center rounded-full bg-lux-gradient shadow-glow" animate={{ rotate: [0, 6, -6, 0], scale: [1, 1.04, 1] }} transition={{ repeat: Infinity, duration: 6 }}>
                  <span className="font-display text-5xl font-bold italic text-white">RR</span>
                </motion.div>
                <p className="eyebrow">{returning ? "Personalize RR Closet" : "Welcome to RR Closet"}</p>
                <h1 className="mt-3 text-4xl font-semibold leading-tight sm:text-6xl">
                  {returning ? <>Let&apos;s make it <span className="text-lux italic">all about you</span></> : <>Meet your personal <span className="text-lux italic">AI stylist</span></>}
                </h1>
                <p className="mx-auto mt-4 max-w-md text-ink-muted">
                  {returning
                    ? "A few quick questions so every look, tip and inspiration fits you perfectly. Your closet, looks and photos stay exactly as they are."
                    : "A few quick questions about you and your style — then your closet starts dressing you, beautifully, every single day."}
                </p>
              </div>
            )}

            {key === "name" && (
              <Q eyebrow={n("name")} title="What shall I call you?">
                <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name" className="mt-8 h-16 rounded-3xl text-xl" aria-label="Your name" onKeyDown={(e) => e.key === "Enter" && name.trim() && go(1)} />
              </Q>
            )}

            {key === "gender" && (
              <Q eyebrow={n("gender")} title="I'm styling…" sub="This sets which pieces, shapes and looks I suggest.">
                <Options
                  cols="grid-cols-2"
                  value={gender}
                  onPick={(v) => { setGender(v); if (v === "male") { setModesty("standard"); setShape("unsure"); } else if (gender === "male") { setModesty(null); setShape("unsure"); } }}
                  options={[
                    { v: "female" as const, title: "A woman", body: "Womenswear, hijab & modest options" },
                    { v: "male" as const, title: "A man", body: "Menswear, tailoring & streetwear" },
                  ]}
                />
              </Q>
            )}

            {key === "modesty" && (
              <Q eyebrow={n("modesty")} title="How do you like to dress?" sub="Your answer decides what I'll ever suggest to you.">
                <Options
                  value={modesty}
                  onPick={setModesty}
                  options={[
                    { v: "hijab" as const, title: "I wear hijab ✦", body: "Every look hijab-checked: long sleeves, loose fits, full-length hems — plus coordinated hijab shades, fabrics and drapes." },
                    { v: "modest" as const, title: "Modest, without hijab", body: "Long sleeves, loose fits and longer hems — nothing short, sheer or sleeveless." },
                    { v: "standard" as const, title: "Open to all styles", body: "The full range of fashion — dresses, skirts, everything." },
                  ]}
                />
              </Q>
            )}

            {key === "age" && (
              <Q eyebrow={n("age")} title="Your age range" sub="Helps me pitch styles you'll actually love.">
                <div className="mt-6 grid grid-cols-3 gap-2">
                  {AGE_RANGES.map((a) => (
                    <button key={a.key} type="button" onClick={() => setAge(a.key)} aria-pressed={age === a.key} className={cn("rounded-2xl py-4 font-display text-xl font-semibold transition", age === a.key ? "bg-ink text-white shadow-lift" : "glass text-ink")}>{a.label}</button>
                  ))}
                </div>
              </Q>
            )}

            {key === "body" && (
              <Q eyebrow={n("body")} title="Height & weight" sub="Optional — used only to suggest flattering proportions and fits. Private to you.">
                <div className="mt-6 inline-flex rounded-full bg-white/70 p-1 shadow-pearl">
                  {[true, false].map((m) => (
                    <button key={String(m)} type="button" onClick={() => { setMetric(m); setHeight(""); setWeight(""); }} aria-pressed={metric === m} className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", metric === m ? "bg-ink text-white" : "text-ink-soft")}>{m ? "cm · kg" : "in · lb"}</button>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-semibold text-ink-soft">Height ({metric ? "cm" : "inches"})</span>
                    <Input inputMode="decimal" value={height} onChange={(e) => setHeight(e.target.value.replace(/[^\d.]/g, ""))} placeholder={metric ? "e.g. 165" : "e.g. 65"} className="mt-1 h-14 rounded-2xl text-lg" />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-ink-soft">Weight ({metric ? "kg" : "lb"})</span>
                    <Input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value.replace(/[^\d.]/g, ""))} placeholder={metric ? "e.g. 60" : "e.g. 130"} className="mt-1 h-14 rounded-2xl text-lg" />
                  </label>
                </div>
                {height && !toCm(height) && <p className="mt-2 text-xs text-[#B42335]">That height looks off — please check the unit.</p>}
              </Q>
            )}

            {key === "shape" && (
              <Q eyebrow={n("shape")} title="Your body shape" sub="Every shape is beautiful — this just helps me balance proportions.">
                <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {BODY_SHAPES[female ? "female" : "male"].map((b) => (
                    <button key={b.key} type="button" onClick={() => setShape(b.key)} aria-pressed={shape === b.key} className={cn("rounded-3xl p-4 text-left transition", shape === b.key ? "bg-ink text-white shadow-lift" : "glass text-ink")}>
                      <p className="font-display text-lg font-semibold">{b.label}</p>
                      <p className={cn("mt-0.5 text-xs", shape === b.key ? "text-white/70" : "text-ink-muted")}>{b.hint}</p>
                    </button>
                  ))}
                </div>
              </Q>
            )}

            {key === "skin" && (
              <Q eyebrow={n("skin")} title="Skin tone & undertone" sub="So the colors near your face always glow.">
                <div className="mt-6 flex flex-wrap gap-3">
                  {SKIN_TONES.map((t) => (
                    <button key={t.key} type="button" onClick={() => setSkin(skin === t.key ? null : t.key)} aria-pressed={skin === t.key} className="flex flex-col items-center gap-1.5">
                      <span className={cn("grid size-14 place-items-center rounded-full shadow-pearl ring-4 transition", skin === t.key ? "ring-emerald" : "ring-white")} style={{ background: t.hex }}>
                        {skin === t.key && <Check className="size-5 text-white drop-shadow" />}
                      </span>
                      <span className="text-xs font-semibold text-ink-soft">{t.label}</span>
                    </button>
                  ))}
                </div>
                <p className="eyebrow mt-6">Undertone</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {UNDERTONES.map((u) => (
                    <button key={u.key} type="button" onClick={() => setUndertone(u.key)} aria-pressed={undertone === u.key} className={cn("rounded-2xl p-3 text-left transition", undertone === u.key ? "bg-ink text-white shadow-lift" : "glass text-ink")}>
                      <p className="font-semibold">{u.label}</p>
                      <p className={cn("text-xs", undertone === u.key ? "text-white/70" : "text-ink-muted")}>{u.hint}</p>
                    </button>
                  ))}
                </div>
              </Q>
            )}

            {key === "fit" && (
              <Q eyebrow={n("fit")} title="How do you like things to fit?">
                <Options
                  value={fit}
                  onPick={setFit}
                  options={FITS.filter((f) => !(modesty === "hijab" && female && f.key === "fitted")).map((f) => ({ v: f.key, title: f.label, body: f.hint }))}
                />
              </Q>
            )}

            {key === "style" && (
              <Q eyebrow={n("style")} title="Your style DNA" sub="Choose all that feel like you.">
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {STYLE_TYPES.filter((s) => female || s.key !== "modest").map((s) => {
                    const on = styles.includes(s.key);
                    return (
                      <button key={s.key} type="button" onClick={() => setStyles(on ? styles.filter((x) => x !== s.key) : [...styles, s.key])} aria-pressed={on} className={cn("relative rounded-3xl p-4 text-left transition", on ? "bg-ink text-white shadow-lift" : "glass text-ink")}>
                        {on && <Check className="absolute right-3 top-3 size-4 text-aqua" />}
                        <p className="font-display text-xl font-semibold">{s.label}</p>
                        <p className={cn("mt-1 text-xs", on ? "text-white/70" : "text-ink-muted")}>{s.description}</p>
                      </button>
                    );
                  })}
                </div>
              </Q>
            )}

            {key === "city" && (
              <Q eyebrow={n("city")} title="Where do you dress?" sub="I read the forecast so your layers are always right. Leave blank to use your location.">
                <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Dubai, Paris, New York…" className="mt-8 h-16 rounded-3xl text-xl" aria-label="City" />
              </Q>
            )}

            {key === "closet" && (
              <Q eyebrow="Final step" title="Start your closet">
                <Options
                  value={sample}
                  onPick={setSample}
                  options={[
                    { v: true, title: "Begin with a curated sample closet", body: gender === "male" ? "Elegant menswear pieces and ready-made looks to explore every feature. Remove anytime." : modesty === "hijab" ? "Elegant pieces — including hijabs, an abaya and maxi layers — plus ready-made looks. Remove anytime." : "Elegant pieces and ready-made looks so you can explore every feature. Remove anytime." },
                    { v: false, title: "Start from a blank canvas", body: "Photograph and add your own pieces one by one." },
                  ]}
                />
              </Q>
            )}
          </motion.section>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between gap-3 pb-4">
        <Button variant="ghost" onClick={() => go(-1)} disabled={step === 0}><ArrowLeft /> Back</Button>
        {!isLast ? (
          <Button size="lg" onClick={() => go(1)} disabled={!canContinue}>Continue <ArrowRight /></Button>
        ) : (
          <Button size="lg" onClick={finish} disabled={!gender || !age || !name.trim()} loading={update.isPending}><Sparkles /> {returning ? "Save my profile" : "Enter my closet"}</Button>
        )}
      </div>
    </div>
  );
}

function Q({ eyebrow, title, sub, children }: { eyebrow: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-2 text-4xl font-semibold sm:text-5xl">{title}</h2>
      {sub && <p className="mt-2 text-ink-muted">{sub}</p>}
      {children}
    </div>
  );
}

function Options<T extends string | boolean>({ value, onPick, options, cols }: { value: T | null; onPick: (v: T) => void; options: { v: T; title: string; body: string }[]; cols?: string }) {
  return (
    <div className={cn("mt-6 grid gap-3", cols)}>
      {options.map((o) => (
        <motion.button key={String(o.v)} type="button" whileTap={{ scale: 0.97 }} onClick={() => onPick(o.v)} aria-pressed={value === o.v} className={cn("rounded-3xl p-5 text-left transition", value === o.v ? "bg-ink text-white shadow-lift" : "glass text-ink")}>
          <p className="font-display text-2xl font-semibold">{o.title}</p>
          <p className={cn("mt-1 text-sm", value === o.v ? "text-white/75" : "text-ink-muted")}>{o.body}</p>
        </motion.button>
      ))}
    </div>
  );
}
