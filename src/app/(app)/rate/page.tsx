"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Camera, Check, ImagePlus, Lock, RotateCcw, ShieldCheck, Sparkles, Wand2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AiThinking } from "@/components/fx/effects";
import { ItemVisual } from "@/components/garment/item-visual";
import { LiveCamera } from "@/components/streak/live-camera";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/misc";
import { VERDICT_COPY, type LookRating } from "@/lib/ai/rating";
import { PAID_AI } from "@/lib/ai/flags";
import { OCCASIONS } from "@/lib/constants/styles";
import { closetMatches, rateOnDevice } from "@/lib/engine/look-rating";
import { analyzeImage, compressImage } from "@/lib/image/analyze";
import { useItems, useProfile } from "@/lib/hooks/queries";
import { audienceOf, describeForStylist } from "@/lib/profile/traits";
import type { ClothingItem, Occasion } from "@/lib/types";
import { cn } from "@/lib/utils";

type Result = { rating: LookRating; matches: ClothingItem[]; note?: string };

const RING = 2 * Math.PI * 54;

export default function RatePage() {
  const { data: profile } = useProfile();
  const { data: items = [] } = useItems();
  const audience = audienceOf(profile);
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const rate = async (dataUrl: string) => {
    setPhoto(dataUrl);
    setResult(null);
    setBusy(true);
    try {
      const { colors } = await analyzeImage(dataUrl);
      const matches = closetMatches(colors, items, audience, 3);
      const res = !PAID_AI ? null : await fetch("/api/stylist/rate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(45_000),
        body: JSON.stringify({
          image: dataUrl,
          audience,
          about: describeForStylist(profile?.traits) ?? undefined,
          occasion: occasion ? OCCASIONS.find((o) => o.key === occasion)?.label : undefined,
          name: profile?.displayName || undefined,
        }),
      })
        .then((r) => r.json())
        .catch(() => null);
      if (res?.notOutfit) {
        setPhoto(null);
        toast("I couldn't spot an outfit there", { description: "Try a full-length photo of your look, in good light." });
        return;
      }
      if (res?.rating) return setResult({ rating: res.rating, matches });
      // AI unavailable (offline, no credits…) — rate the color story on-device instead.
      setResult({
        rating: rateOnDevice(colors, { audience, traits: profile?.traits, closet: items }),
        matches,
        note: PAID_AI ? "Quick color read — full AI styling notes return when the AI stylist is back online." : undefined,
      });
    } catch {
      toast.error("Couldn't read that photo", { description: "Please try another one." });
      setPhoto(null);
    } finally {
      setBusy(false);
    }
  };

  const fromFile = async (file?: File) => {
    if (!file) return;
    const { dataUrl } = await compressImage(file, 1024, 0.85);
    await rate(dataUrl);
  };

  const fromCamera = async (blob: Blob) => {
    setCameraOpen(false);
    const { dataUrl } = await compressImage(new File([blob], "look.jpg", { type: blob.type || "image/jpeg" }), 1024, 0.85);
    await rate(dataUrl);
  };

  const reset = () => {
    setPhoto(null);
    setResult(null);
  };

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Rate my look</p>
        <h1 className="mt-1 text-4xl font-semibold sm:text-5xl">How&apos;s my <span className="text-lux italic">outfit?</span></h1>
        <p className="mt-1 max-w-xl text-ink-muted">Snap or upload your look — get a friendly score, what&apos;s working, and a few tiny tweaks to make it shine.</p>
      </header>

      {!photo && (
        <section className="glass rounded-4xl p-6 sm:p-8">
          <p className="eyebrow">Where are you going? (optional)</p>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {OCCASIONS.map((o) => (
              <Chip key={o.key} active={occasion === o.key} onClick={() => setOccasion(occasion === o.key ? null : o.key)}>
                <span aria-hidden>{o.emoji}</span> {o.label}
              </Chip>
            ))}
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Button size="lg" onClick={() => setCameraOpen(true)}><Camera /> Take a photo</Button>
            <Button size="lg" variant="outline" onClick={() => fileRef.current?.click()}><ImagePlus /> Upload from gallery</Button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" aria-label="Upload outfit photo" onChange={(e) => { void fromFile(e.target.files?.[0]); e.target.value = ""; }} />
          <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-muted">
            <Lock className="size-3" /> Your photo is only used for this rating — it isn&apos;t saved.
          </p>
          {(audience === "hijab" || audience === "modest") && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-ink"><ShieldCheck className="size-3.5" /> Tips are {audience === "hijab" ? "hijab" : "modesty"}-checked for you</p>
          )}
        </section>
      )}

      {photo && (
        <section className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="glass relative overflow-hidden rounded-4xl p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="Your outfit" className="max-h-[70dvh] w-full rounded-[1.6rem] object-contain" />
            <AnimatePresence>
              {busy && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-2 grid place-items-center overflow-hidden rounded-[1.6rem] bg-white/60 backdrop-blur-sm">
                  <motion.div className="absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-aqua/50 to-transparent" animate={{ y: ["-20%", "520%"] }} transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }} />
                  <AiThinking messages={["Reading your colors", "Checking proportions", "Matching your closet", "Writing your notes"]} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {result && <RatingCard result={result} onAgain={reset} />}
        </section>
      )}

      <LiveCamera open={cameraOpen} onClose={() => setCameraOpen(false)} onSubmit={async (blob) => fromCamera(blob)} title="Rate my look" confirmLabel="Rate this look" />
    </div>
  );
}

function RatingCard({ result, onAgain }: { result: Result; onAgain: () => void }) {
  const { rating, matches, note } = result;
  const v = VERDICT_COPY[rating.verdict];
  const tone = rating.verdict === "stunning" || rating.verdict === "great" ? "from-emerald to-teal" : rating.verdict === "almost" ? "from-[#FFB547] to-[#F28C38]" : "from-royal to-teal";
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-4xl p-6 sm:p-8">
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:gap-5 sm:text-left">
        <div className="relative size-32 shrink-0">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
            <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(14,42,47,0.08)" strokeWidth="10" />
            <defs>
              <linearGradient id="rate-g" x1="0" x2="1">
                <stop offset="0" stopColor="#14B88F" />
                <stop offset="1" stopColor="#246BFD" />
              </linearGradient>
            </defs>
            <motion.circle cx="60" cy="60" r="54" fill="none" stroke="url(#rate-g)" strokeWidth="10" strokeLinecap="round" strokeDasharray={RING} initial={{ strokeDashoffset: RING }} animate={{ strokeDashoffset: RING * (1 - rating.score / 100) }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="font-display text-4xl font-semibold leading-none">{rating.score}</p>
              <p className="text-[0.6rem] font-semibold uppercase tracking-wider text-ink-muted">/ 100</p>
            </div>
          </div>
        </div>
        <div className="min-w-0">
          <span className={cn("inline-block rounded-full bg-gradient-to-r px-3 py-1 text-xs font-bold text-white", tone)}>{v.label}</span>
          <p className="mt-2 font-display text-2xl font-semibold leading-snug">{rating.headline}</p>
          <p className="mt-1 text-sm text-ink-muted">{v.line}</p>
        </div>
      </div>

      {rating.strengths.length > 0 && (
        <div className="mt-6">
          <p className="eyebrow">What&apos;s working</p>
          <ul className="mt-2 space-y-1.5">
            {rating.strengths.map((s) => (
              <li key={s} className="flex gap-2 text-sm text-ink-soft"><Check className="mt-0.5 size-4 shrink-0 text-emerald" /> {s}</li>
            ))}
          </ul>
        </div>
      )}

      {rating.tweaks.length > 0 && (
        <div className="mt-5">
          <p className="eyebrow">Little touches to try</p>
          <ul className="mt-2 space-y-2">
            {rating.tweaks.map((t) => (
              <li key={t.tip} className="rounded-2xl bg-white/70 p-3 text-sm">
                <p className="flex gap-2 font-semibold text-ink"><Sparkles className="mt-0.5 size-4 shrink-0 text-royal" /> {t.tip}</p>
                {t.why && <p className="mt-0.5 pl-6 text-xs text-ink-muted">{t.why}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {rating.coverageNote && (
        <p className="mt-4 flex gap-2 rounded-2xl bg-aqua/25 p-3 text-sm text-emerald-ink"><ShieldCheck className="mt-0.5 size-4 shrink-0" /> {rating.coverageNote}</p>
      )}

      {matches.length > 0 && (
        <div className="mt-5">
          <p className="eyebrow">From your closet</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {matches.map((m) => (
              <div key={m.id} className="text-center">
                <ItemVisual item={m} className="aspect-square rounded-2xl" />
                <p className="mt-1 truncate text-[0.7rem] font-semibold text-ink-soft">{m.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {note && <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-muted"><Wand2 className="size-3.5" /> {note}</p>}

      <Button variant="outline" className="mt-6" onClick={onAgain}><RotateCcw /> Rate another look</Button>
    </motion.div>
  );
}
