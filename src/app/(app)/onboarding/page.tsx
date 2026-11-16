"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo, LuxuryLoader } from "@/components/fx/effects";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { STYLE_TYPES } from "@/lib/constants/styles";
import { useProfile, useSeedDemo, useUpdateProfile } from "@/lib/hooks/queries";
import type { StyleType } from "@/lib/types";
import { cn } from "@/lib/utils";

const STEPS = ["Welcome", "Name", "Hijab", "Style", "City", "Closet"];

export default function OnboardingPage() {
  const router = useRouter();
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const seed = useSeedDemo();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [name, setName] = useState("");
  const [styles, setStyles] = useState<StyleType[]>([]);
  const [city, setCity] = useState("");
  const [sample, setSample] = useState(true);
  const [hijab, setHijab] = useState<boolean | null>(true);
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    if (profile?.displayName) setName(profile.displayName);
    if (profile?.preferredStyles?.length) setStyles(profile.preferredStyles);
  }, [profile]);

  const go = (d: number) => {
    setDir(d);
    setStep((s) => Math.max(0, Math.min(STEPS.length - 1, s + d)));
  };

  const finish = async () => {
    setFinishing(true);
    const finalStyles = hijab && !styles.includes("modest") ? [...styles, "modest" as StyleType] : styles;
    await update.mutateAsync({ displayName: name.trim(), preferredStyles: finalStyles, city: city.trim() || null, wearsHijab: !!hijab, onboarded: true });
    if (sample) await seed.mutateAsync({ hijab: !!hijab });
    router.replace("/home");
  };

  if (finishing) return <div className="grid min-h-dvh place-items-center"><LuxuryLoader label="Tailoring your closet" /></div>;

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5 py-8">
      <div className="flex items-center justify-between">
        <Logo />
        <div className="flex gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => <motion.span key={s} className="h-1.5 rounded-full bg-emerald-deep" animate={{ width: i === step ? 28 : 8, opacity: i <= step ? 1 : 0.2 }} />)}
        </div>
      </div>

      <div className="relative flex flex-1 items-center">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.section
            key={step}
            custom={dir}
            initial={{ opacity: 0, x: dir * 60, filter: "blur(8px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, x: dir * -60, filter: "blur(8px)" }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="w-full py-10"
          >
            {step === 0 && (
              <div className="text-center">
                <motion.div className="mx-auto mb-8 grid size-28 place-items-center rounded-full bg-lux-gradient shadow-glow" animate={{ rotate: [0, 6, -6, 0], scale: [1, 1.04, 1] }} transition={{ repeat: Infinity, duration: 6 }}>
                  <span className="font-display text-5xl font-bold italic text-white">RR</span>
                </motion.div>
                <p className="eyebrow">Welcome to RR Closet</p>
                <h1 className="mt-3 text-5xl font-semibold leading-tight sm:text-6xl">Meet your personal <span className="text-lux italic">AI luxury stylist</span></h1>
                <p className="mx-auto mt-4 max-w-md text-ink-muted">Made for hijabi girls who love fashion. A few quick questions and your closet will start dressing you — beautifully, every single day.</p>
              </div>
            )}
            {step === 1 && (
              <div>
                <p className="eyebrow">Step one</p>
                <h2 className="mt-2 text-5xl font-semibold">What shall I call you?</h2>
                <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name" className="mt-8 h-16 rounded-3xl text-xl" aria-label="Your name" onKeyDown={(e) => e.key === "Enter" && name.trim() && go(1)} />
              </div>
            )}
            {step === 2 && (
              <div>
                <p className="eyebrow">Step two</p>
                <h2 className="mt-2 text-5xl font-semibold">Your hijab, <span className="text-lux italic">your signature</span></h2>
                <p className="mt-2 text-ink-muted">RR Closet was made for hijabi girls who love fashion. Every trend, every look, every occasion — styled beautifully with your hijab.</p>
                <div className="relative mt-6 h-44 overflow-hidden rounded-4xl shadow-lift sm:h-56">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/inspo/hj-1.jpg" alt="Hijabi woman in a mustard maxi dress" className="h-full w-full object-cover object-[50%_25%]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
                  <p className="absolute bottom-4 left-5 font-display text-2xl italic text-white">Hijabi &amp; haute couture.</p>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-[1.6fr_1fr]">
                  {[
                    { v: true, title: "I wear hijab ✦", body: "Hijab Studio, coordinated hijab colors and drapes, the Hijabi Edit of every trend — all made for you." },
                    { v: false, title: "I don't wear hijab", body: "Show me looks without a hijab." },
                  ].map((o) => (
                    <motion.button
                      key={String(o.v)}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        setHijab(o.v);
                        if (o.v && !styles.includes("modest")) setStyles([...styles, "modest"]);
                        setDir(1);
                        setStep(3);
                      }}
                      aria-pressed={hijab === o.v}
                      className={cn("rounded-3xl p-5 text-left transition", hijab === o.v ? "bg-ink text-white shadow-lift" : "glass text-ink")}
                    >
                      <p className="font-display text-2xl font-semibold">{o.title}</p>
                      <p className={cn("mt-1 text-sm", hijab === o.v ? "text-white/75" : "text-ink-muted")}>{o.body}</p>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}
            {step === 3 && (
              <div>
                <p className="eyebrow">Step three</p>
                <h2 className="mt-2 text-5xl font-semibold">Your style DNA</h2>
                <p className="mt-2 text-ink-muted">Choose all that feel like you.</p>
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {STYLE_TYPES.map((s, i) => {
                    const on = styles.includes(s.key);
                    return (
                      <motion.button
                        key={s.key}
                        type="button"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setStyles(on ? styles.filter((x) => x !== s.key) : [...styles, s.key])}
                        aria-pressed={on}
                        className={cn("relative rounded-3xl p-4 text-left transition", on ? "bg-ink text-white shadow-lift" : "glass text-ink")}
                      >
                        {on && <Check className="absolute right-3 top-3 size-4 text-aqua" />}
                        <p className="font-display text-xl font-semibold">{s.label}</p>
                        <p className={cn("mt-1 text-xs", on ? "text-white/70" : "text-ink-muted")}>{s.description}</p>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}
            {step === 4 && (
              <div>
                <p className="eyebrow">Step four</p>
                <h2 className="mt-2 text-5xl font-semibold">Where do you dress?</h2>
                <p className="mt-2 text-ink-muted">I read the forecast so your layers are always right. Leave blank to use your location.</p>
                <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Dubai, Paris, New York…" className="mt-8 h-16 rounded-3xl text-xl" aria-label="City" />
              </div>
            )}
            {step === 5 && (
              <div>
                <p className="eyebrow">Final step</p>
                <h2 className="mt-2 text-5xl font-semibold">Start your closet</h2>
                <div className="mt-6 grid gap-3">
                  {[
                    { v: true, title: "Begin with a curated sample closet", body: hijab ? "Around 45 elegant pieces — including hijabs, an abaya and maxi layers — plus ready-made looks. Remove anytime." : "39 elegant pieces and ready-made looks so you can explore every feature right away. Remove anytime." },
                    { v: false, title: "Start from a blank canvas", body: "Photograph and add your own pieces one by one." },
                  ].map((o) => (
                    <button key={String(o.v)} type="button" onClick={() => setSample(o.v)} aria-pressed={sample === o.v} className={cn("rounded-3xl p-5 text-left transition", sample === o.v ? "glass-strong ring-2 ring-emerald" : "glass opacity-80")}>
                      <p className="font-display text-2xl font-semibold">{o.title}</p>
                      <p className="mt-1 text-sm text-ink-muted">{o.body}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.section>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between gap-3 pb-4">
        <Button variant="ghost" onClick={() => go(-1)} disabled={step === 0}><ArrowLeft /> Back</Button>
        {step < STEPS.length - 1 ? (
          <Button size="lg" onClick={() => go(1)} disabled={(step === 1 && !name.trim()) || (step === 2 && hijab === null)}>Continue <ArrowRight /></Button>
        ) : (
          <Button size="lg" onClick={finish}><Sparkles /> Enter my closet</Button>
        )}
      </div>
    </div>
  );
}
