"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, ImagePlus, Lock, Save, Shirt, Trash2, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AvatarFigure } from "@/components/avatar/avatar-figure";
import { ChipRow, Slider, Swatches, useMyAvatar } from "@/components/avatar/controls";
import { LuxuryLoader } from "@/components/fx/effects";
import { LiveCamera } from "@/components/streak/live-camera";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/field";
import {
  BLUSH_COLORS,
  BODY_SHAPES,
  BROW_SHAPES,
  EYE_COLORS,
  EYE_SHAPES,
  FACE_SHAPES,
  FACIAL_HAIR,
  HAIR_COLORS,
  HAIR_STYLES,
  HIJAB_COLORS,
  HIJAB_STYLES,
  LIP_COLORS,
  LIP_SHAPES,
  MEN_HAIR,
  NOSE_SHAPES,
  PRESET_MODELS,
  SKIN_TONES,
  avatarFromTraits,
  estimateMeasurements,
  estimateSize,
  newAvatar,
  type AvatarConfig,
} from "@/lib/avatar/model";
import { compressImage } from "@/lib/image/analyze";
import { PAID_AI } from "@/lib/ai/flags";
import { useSaveAvatar, useSetAvatarPhoto } from "@/lib/hooks/queries";
import { cn } from "@/lib/utils";

type Tab = "body" | "skin" | "face" | "hair" | "details" | "photo";

export default function AvatarPage() {
  const { avatar: initial, isNew, isLoading, audience } = useMyAvatar();
  const save = useSaveAvatar();
  const setPhoto = useSetAvatarPhoto();
  const [a, setA] = useState<AvatarConfig | null>(null);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<Tab>("body");
  const [view, setView] = useState<"full" | "portrait">("full");
  const [autoMeasure, setAutoMeasure] = useState(true);
  const [cameraOpen, setCameraOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initial && !a) setA(initial);
  }, [initial, a]);

  if (isLoading || !a) return <div className="grid min-h-[50dvh] place-items-center"><LuxuryLoader label="Preparing your avatar" /></div>;

  const male = a.gender === "male";
  const hijabLocked = audience === "hijab";
  const set = (p: Partial<AvatarConfig>) => {
    setA((cur) => {
      if (!cur) return cur;
      let next = { ...cur, ...p };
      if (autoMeasure && ("heightCm" in p || "weightKg" in p || "bodyShape" in p)) {
        const m = estimateMeasurements(next.heightCm, next.weightKg, next.bodyShape);
        next = { ...next, ...m, ...(male ? { shoulderCm: Math.round(m.shoulderCm * 1.12) } : {}) };
      }
      next.clothingSize = estimateSize(next);
      if (hijabLocked) next.hijabOn = true;
      if (male) next.hijabOn = false;
      return next;
    });
    setDirty(true);
  };

  const persist = async () => {
    try {
      await save.mutateAsync({ ...a, isPrimary: true, updatedAt: new Date().toISOString() });
      setDirty(false);
      toast.success("Avatar saved", { description: "Try your outfits on it any time." });
    } catch (e) {
      toast.error("Couldn't save your avatar", { description: e instanceof Error ? e.message : undefined });
    }
  };

  const uploadPhoto = async (blob: Blob) => {
    try {
      const { blob: small } = await compressImage(new File([blob], "me.jpg", { type: blob.type || "image/jpeg" }), 1280, 0.88);
      const next = await setPhoto.mutateAsync({ avatar: a, photo: small });
      setA(next);
      toast.success("Reference photo saved privately");
    } catch (e) {
      toast.error("Couldn't save the photo", { description: e instanceof Error ? e.message : undefined });
    }
  };

  const presets = male
    ? [
        { name: "Classic", config: avatarFromTraits(a.name, { gender: "male", modesty: "standard", heightCm: 178, weightKg: 75, bodyShape: "rectangle", skinTone: "light", undertone: "neutral" }, false) },
        { name: "Athletic", config: { ...avatarFromTraits(a.name, { gender: "male", modesty: "standard", heightCm: 183, weightKg: 82, bodyShape: "trapezoid", skinTone: "tan", undertone: "warm" }, false), hairStyle: "textured-top" as const, facialHair: "stubble" as const } },
        { name: "Bearded", config: { ...avatarFromTraits(a.name, { gender: "male", modesty: "standard", heightCm: 175, weightKg: 84, bodyShape: "oval", skinTone: "deep", undertone: "warm" }, false), hairStyle: "buzz" as const, facialHair: "full-beard" as const } },
        { name: "Slim", config: { ...avatarFromTraits(a.name, { gender: "male", modesty: "standard", heightCm: 172, weightKg: 62, bodyShape: "rectangle", skinTone: "medium", undertone: "cool" }, false), hairStyle: "side-part" as const } },
      ]
    : PRESET_MODELS.filter((p) => !hijabLocked || p.config.hijabOn).map((p) => ({ name: p.name, config: { ...newAvatar(a.name, p.config), gender: "female" as const } }));

  const TABS: [Tab, string][] = [["body", "Body"], ["skin", "Skin"], ["face", "Face"], ["hair", hijabLocked ? "Hijab" : "Hair"], ["details", "Details"], ...(PAID_AI ? [["photo", "Photo"] as [Tab, string]] : [])];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Your avatar</p>
          <h1 className="mt-1 text-4xl font-semibold sm:text-5xl">Build your <span className="text-lux italic">digital twin</span></h1>
          <p className="mt-1 max-w-xl text-ink-muted">{isNew ? "We started it from your style profile — make it look just like you, then try outfits on it." : "Fine-tune your avatar, then try outfits on it."}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild><Link href="/try-on"><Shirt /> Try outfits on</Link></Button>
          <Button onClick={persist} loading={save.isPending} disabled={!dirty && !isNew}><Save /> {isNew ? "Save avatar" : "Save changes"}</Button>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="glass relative overflow-hidden rounded-4xl p-3">
            <div className="absolute right-4 top-4 z-10 inline-flex rounded-full bg-white/80 p-1 shadow-pearl">
              {(["full", "portrait"] as const).map((v) => (
                <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} className={cn("rounded-full px-3 py-1 text-xs font-semibold capitalize", view === v ? "bg-ink text-white" : "text-ink-soft")}>{v === "full" ? "Full" : "Face"}</button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={view} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AvatarFigure avatar={a} view={view} className="mx-auto h-[56dvh] max-h-[620px] w-full" />
              </motion.div>
            </AnimatePresence>
            <p className="pb-1 text-center text-xs text-ink-muted">
              {a.heightCm} cm · size {a.clothingSize} · {BODY_SHAPES.find((s) => s.key === a.bodyShape)?.label}
            </p>
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-none" aria-label="Start from a model">
            {presets.map((p) => (
              <button key={p.name} type="button" onClick={() => { setA({ ...p.config, id: a.id, name: a.name, photoPath: a.photoPath, photoUrl: a.photoUrl, isPrimary: true, createdAt: a.createdAt, gender: male ? "male" : "female", hijabOn: hijabLocked ? true : male ? false : p.config.hijabOn }); setDirty(true); }} className="glass w-20 shrink-0 rounded-2xl p-1.5 text-center">
                <AvatarFigure avatar={p.config} view="portrait" className="h-16 w-full" />
                <span className="text-[0.65rem] font-semibold text-ink-soft">{p.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="glass rounded-4xl p-5 sm:p-6">
          <div className="-mx-1 flex gap-1 overflow-x-auto pb-1 scrollbar-none" role="tablist">
            {TABS.map(([k, label]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition", tab === k ? "bg-ink text-white" : "text-ink-soft hover:bg-white/70")}>{label}</button>
            ))}
          </div>

          <div className="mt-5 space-y-5">
            {tab === "body" && (
              <>
                <Slider label="Height" value={a.heightCm} min={140} max={205} onChange={(v) => set({ heightCm: v })} format={(v) => `${v} cm`} />
                <Slider label="Weight" value={a.weightKg} min={35} max={160} onChange={(v) => set({ weightKg: v })} format={(v) => `${v} kg`} />
                <ChipRow label="Body shape" value={a.bodyShape} options={BODY_SHAPES} onChange={(v) => set({ bodyShape: v })} />
                <div className="flex items-center justify-between rounded-2xl bg-white/60 px-3 py-2.5">
                  <span className="text-xs"><span className="font-semibold text-ink">Auto measurements</span><span className="block text-ink-muted">Estimated from height, weight and shape</span></span>
                  <Switch label="Auto measurements" checked={autoMeasure} onChange={setAutoMeasure} />
                </div>
                {!autoMeasure && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Slider label={male ? "Chest" : "Bust"} value={a.bustCm} min={65} max={160} onChange={(v) => set({ bustCm: v })} format={(v) => `${v} cm`} />
                    <Slider label="Waist" value={a.waistCm} min={50} max={160} onChange={(v) => set({ waistCm: v })} format={(v) => `${v} cm`} />
                    <Slider label="Hips" value={a.hipsCm} min={70} max={170} onChange={(v) => set({ hipsCm: v })} format={(v) => `${v} cm`} />
                    <Slider label="Shoulders" value={a.shoulderCm} min={30} max={56} onChange={(v) => set({ shoulderCm: v })} format={(v) => `${v} cm`} />
                  </div>
                )}
                <Slider label="Leg length" value={a.legRatio} min={0.9} max={1.1} step={0.01} onChange={(v) => set({ legRatio: v })} format={(v) => (v < 0.97 ? "Shorter" : v > 1.03 ? "Longer" : "Average")} />
                <Slider label="Arms & calves" value={a.limbFullness} min={0} max={1} step={0.05} onChange={(v) => set({ limbFullness: v })} format={(v) => (v < 0.3 ? "Slim" : v > 0.7 ? "Full" : "Medium")} />
                <ChipRow label="Posture" value={a.posture} options={[{ key: "relaxed", label: "Relaxed" }, { key: "elegant", label: "Elegant" }, { key: "confident", label: "Confident" }]} onChange={(v) => set({ posture: v })} />
                <Slider label="Shoe size (EU)" value={a.shoeSizeEU} min={34} max={48} onChange={(v) => set({ shoeSizeEU: v })} />
              </>
            )}

            {tab === "skin" && (
              <>
                <Swatches label="Skin tone" value={a.skinTone} colors={SKIN_TONES} onChange={(v) => set({ skinTone: v })} />
                <ChipRow label="Undertone" value={a.undertone} options={[{ key: "warm", label: "Warm" }, { key: "cool", label: "Cool" }, { key: "neutral", label: "Neutral" }, { key: "olive", label: "Olive" }]} onChange={(v) => set({ undertone: v })} />
              </>
            )}

            {tab === "face" && (
              <>
                <ChipRow label="Face shape" value={a.faceShape} options={FACE_SHAPES} onChange={(v) => set({ faceShape: v })} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Slider label="Face width" value={a.faceWidth} min={0} max={1} step={0.05} onChange={(v) => set({ faceWidth: v })} format={(v) => `${Math.round(v * 100)}`} />
                  <Slider label="Jaw" value={a.jaw} min={0} max={1} step={0.05} onChange={(v) => set({ jaw: v })} format={(v) => (v < 0.35 ? "Soft" : v > 0.65 ? "Strong" : "Balanced")} />
                </div>
                <ChipRow label="Eyes" value={a.eyeShape} options={EYE_SHAPES} onChange={(v) => set({ eyeShape: v })} />
                <Swatches value={a.eyeColor} colors={EYE_COLORS} onChange={(v) => set({ eyeColor: v })} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Slider label="Eye size" value={a.eyeSize} min={0} max={1} step={0.05} onChange={(v) => set({ eyeSize: v })} format={(v) => `${Math.round(v * 100)}`} />
                  <Slider label="Lashes" value={a.lashes} min={0} max={1} step={0.05} onChange={(v) => set({ lashes: v })} format={(v) => `${Math.round(v * 100)}`} />
                </div>
                {!male && (
                  <div className="flex items-center justify-between rounded-2xl bg-white/60 px-3 py-2.5">
                    <span className="text-xs font-semibold text-ink">Eyeliner</span>
                    <Switch label="Eyeliner" checked={a.eyeliner} onChange={(v) => set({ eyeliner: v })} />
                  </div>
                )}
                <ChipRow label="Brows" value={a.browShape} options={BROW_SHAPES} onChange={(v) => set({ browShape: v })} />
                <Swatches value={a.browColor} colors={HAIR_COLORS.slice(0, 8)} onChange={(v) => set({ browColor: v })} />
                <Slider label="Brow thickness" value={a.browThickness} min={0} max={1} step={0.05} onChange={(v) => set({ browThickness: v })} format={(v) => `${Math.round(v * 100)}`} />
                <ChipRow label="Nose" value={a.noseShape} options={NOSE_SHAPES} onChange={(v) => set({ noseShape: v })} />
                <ChipRow label="Lips" value={a.lipShape} options={LIP_SHAPES} onChange={(v) => set({ lipShape: v })} />
                <Slider label="Lip fullness" value={a.lipFullness} min={0} max={1} step={0.05} onChange={(v) => set({ lipFullness: v })} format={(v) => `${Math.round(v * 100)}`} />
                <Swatches label="Lip color" value={a.lipColor} colors={LIP_COLORS} onChange={(v) => set({ lipColor: v })} />
              </>
            )}

            {tab === "hair" && (
              <>
                {hijabLocked ? (
                  <p className="rounded-2xl bg-aqua/25 p-3 text-xs font-semibold text-emerald-ink">Your avatar always wears a hijab — choose the style and shade you love.</p>
                ) : !male ? (
                  <div className="flex items-center justify-between rounded-2xl bg-white/60 px-3 py-2.5">
                    <span className="text-xs font-semibold text-ink">Wear a hijab</span>
                    <Switch label="Wear a hijab" checked={a.hijabOn} onChange={(v) => set({ hijabOn: v })} />
                  </div>
                ) : null}
                {a.hijabOn && !male ? (
                  <>
                    <ChipRow label="Hijab style" value={a.hijabStyle} options={HIJAB_STYLES} onChange={(v) => set({ hijabStyle: v })} />
                    <Swatches label="Hijab color" value={a.hijabColor} colors={HIJAB_COLORS} onChange={(v) => set({ hijabColor: v })} />
                  </>
                ) : (
                  <>
                    <ChipRow label="Hair style" value={a.hairStyle} options={male ? HAIR_STYLES.filter((h) => MEN_HAIR.includes(h.key)) : HAIR_STYLES.filter((h) => !["crop", "side-part", "buzz", "textured-top"].includes(h.key))} onChange={(v) => set({ hairStyle: v })} />
                    <Swatches label="Hair color" value={a.hairColor} colors={HAIR_COLORS} onChange={(v) => set({ hairColor: v, browColor: v })} />
                    {male && <ChipRow label="Facial hair" value={a.facialHair ?? "none"} options={FACIAL_HAIR} onChange={(v) => set({ facialHair: v })} />}
                  </>
                )}
              </>
            )}

            {tab === "details" && (
              <>
                {!male && (
                  <>
                    <Swatches label="Blush" value={a.blushColor} colors={BLUSH_COLORS} onChange={(v) => set({ blushColor: v })} />
                    <Slider label="Blush intensity" value={a.blushIntensity} min={0} max={1} step={0.05} onChange={(v) => set({ blushIntensity: v })} format={(v) => `${Math.round(v * 100)}`} />
                  </>
                )}
                <Slider label="Freckles" value={a.freckles} min={0} max={1} step={0.05} onChange={(v) => set({ freckles: v })} format={(v) => (v < 0.05 ? "None" : `${Math.round(v * 100)}`)} />
                <ChipRow label="Beauty mark" value={a.beautyMark} options={[{ key: "none", label: "None" }, { key: "left-cheek", label: "Left cheek" }, { key: "right-cheek", label: "Right cheek" }, { key: "above-lip", label: "Above lip" }, { key: "chin", label: "Chin" }]} onChange={(v) => set({ beautyMark: v })} />
                <div className="flex items-center justify-between rounded-2xl bg-white/60 px-3 py-2.5">
                  <span className="text-xs font-semibold text-ink">Dimples</span>
                  <Switch label="Dimples" checked={a.dimples} onChange={(v) => set({ dimples: v })} />
                </div>
                <ChipRow label="Glasses" value={a.glasses} options={[{ key: "none", label: "None" }, { key: "round", label: "Round" }, { key: "cat-eye", label: "Cat-eye" }, { key: "square", label: "Square" }, { key: "rimless", label: "Rimless" }]} onChange={(v) => set({ glasses: v })} />
              </>
            )}

            {tab === "photo" && (
              <div>
                <p className="font-display text-2xl font-semibold">Reference photo</p>
                <p className="mt-1 text-sm text-ink-muted">Optional. Used only for the AI photo try-on, so the result looks like you. A clear, full-length photo in good light works best.</p>
                <div className="mt-4 flex items-start gap-4">
                  <div className="grid size-28 shrink-0 place-items-center overflow-hidden rounded-3xl bg-white/70">
                    {a.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={a.photoUrl} alt="Your reference photo" className="h-full w-full object-cover" />
                    ) : (
                      <UserRound className="size-10 text-ink-muted" />
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <Button size="sm" onClick={() => setCameraOpen(true)} loading={setPhoto.isPending}><Camera /> Take a photo</Button>
                    <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}><ImagePlus /> Upload</Button>
                    {a.photoUrl && (
                      <Button size="sm" variant="ghost" className="text-[#B42335]" onClick={async () => { const next = await setPhoto.mutateAsync({ avatar: a, photo: null }); setA(next); toast.success("Photo removed"); }}>
                        <Trash2 /> Remove
                      </Button>
                    )}
                  </div>
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="sr-only" aria-label="Upload reference photo" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadPhoto(f); e.target.value = ""; }} />
                <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-muted"><Lock className="size-3" /> Stored privately — only you can see it. Please only use a photo of yourself.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <LiveCamera open={cameraOpen} onClose={() => setCameraOpen(false)} onSubmit={async (blob) => { setCameraOpen(false); await uploadPhoto(blob); }} title="Reference photo" confirmLabel="Use this photo" />
    </div>
  );
}
